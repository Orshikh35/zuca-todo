import { shiftDate, todayIn } from "@/lib/agent/digest";
import type { OfficeLog } from "@/lib/office/team";
import { isAdmin } from "@/lib/permissions";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";
import { notifyAssignee } from "@/lib/server/task-notify";
import type { Task } from "@/lib/types";

type Action = "approve" | "reject" | "task" | "revise" | "undo";

/** Засуулах даалгаврын id — ноорогоос тогтмол гардаг тул буцаахад олдоно */
const fixId = (logId: string) => `fix-${logId}`;

/**
 * Ноорог шийдэх: зөвшөөрөх / татгалзах (санал бичиж болно) / засуулах / ZUCA Ops-ийн ажил болгож ажилтанд оноох (assignee_id).
 * Засуулах: ноорог дараалаас гарч («expired», ref нь чөлөөтэй үлдэнэ), агентад санал бүхий даалгавар очно.
 * Буцаах (undo): өөрийн 10 минутын дотор гаргасан шийдвэрийг цуцална.
 * ids-ээр олныг нэг дор шийднэ. Шийдвэр, санал нь агентын дараагийн ажиллагаанд очно (office_brief).
 * Зөвшөөрсөн ч гадагш юу ч автоматаар явахгүй — илгээх, нийтлэхийг хүн өөрөө хийнэ.
 */
export async function POST(req: Request) {
  try {
    const { sb, me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const body = (await req.json().catch(() => ({}))) as { ids?: string[]; action?: Action; feedback?: string; assignee_id?: string | null };
    const ids = (body.ids ?? []).filter((x) => typeof x === "string").slice(0, 100);
    if (!ids.length || !["approve", "reject", "task", "revise", "undo"].includes(body.action ?? "")) throw new HttpError(400, "ids, action шаардлагатай");
    const feedback = (body.feedback ?? "").trim().slice(0, 2000) || null;
    const now = new Date().toISOString();

    if (body.action === "undo") {
      const since = new Date(Date.now() - 10 * 60_000).toISOString();
      // Агент засварыг аль хэдийн эхлүүлсэн бол даалгавар нь «todo» биш — тэр үед ноорогийг буцаахгүй
      const fix = await sb.from("office_tasks").select("id").in("id", ids.map(fixId)).neq("status", "todo");
      if (fix.error) throw new HttpError(500, fix.error.message);
      const started = new Set((fix.data ?? []).map((t: { id: string }) => t.id));
      const back = await sb
        .from("office_logs")
        .update({ status: "pending", feedback: null, reviewed_at: null, reviewed_by: null, updated_at: now })
        .in("id", ids.filter((id) => !started.has(fixId(id))))
        .eq("reviewed_by", me.id)
        .gte("reviewed_at", since)
        .is("task_id", null)
        .select("*");
      if (back.error) throw new HttpError(500, back.error.message);
      const restored = (back.data ?? []) as OfficeLog[];
      if (!restored.length) throw new HttpError(409, "Буцаах боломжгүй болсон байна");
      await sb.from("office_tasks").delete().in("id", restored.map((l) => fixId(l.id))).eq("status", "todo");
      return Response.json({ ok: true, decided: [], restored });
    }
    if (body.action === "revise" && !feedback) throw new HttpError(400, "Юуг өөрчлөхийг бичнэ үү");

    const { data: rows, error } = await sb.from("office_logs").select("*").in("id", ids).eq("kind", "review").eq("status", "pending");
    if (error) throw new HttpError(500, error.message);
    const logs = (rows ?? []) as OfficeLog[];
    if (!logs.length) throw new HttpError(409, "Эдгээрийг аль хэдийн шийдсэн байна");

    let task: Task | null = null;
    if (body.action === "task") {
      if (logs.length !== 1) throw new HttpError(400, "Нэг удаад нэг ноорогийг ажил болгоно");
      const log = logs[0];
      const { data: agent } = await sb.from("office_agents").select("name,role").eq("id", log.agent).maybeSingle();
      const due = log.due ?? shiftDate(todayIn(), 3);
      const ins = await sb
        .from("tasks")
        .insert({
          title: log.title.replace(/^ЯАРАЛТАЙ:\s*/i, "").slice(0, 200),
          description: `${(log.body ?? "").slice(0, 6000)}\n\nАгентын оффис · ${agent ? `${agent.name} (${agent.role})` : log.agent}-ийн ноорогоос.${feedback ? `\nСанал: ${feedback}` : ""}`,
          priority: log.urgent ? "high" : "medium",
          status: "todo",
          assignee_id: body.assignee_id || me.id,
          due_date: due,
          planned_month: due.slice(0, 7),
          tags: ["AI-оффис"],
          source: "agent",
          position: Date.now(),
        })
        .select()
        .single();
      if (ins.error) throw new HttpError(500, ins.error.message);
      task = ins.data as Task;
      // Оноогдсон хүнд (өөр хүн бол) Telegram/имэйлээр мэдэгдэнэ — алдаа гарсан ч шийдвэрийг зогсоохгүй
      await notifyAssignee(sb, task, { actorId: me.id, actorName: me.full_name }).catch(() => {});
    }

    if (body.action === "revise") {
      const add = await sb.from("office_tasks").upsert(
        logs.map((l) => ({
          id: fixId(l.id),
          agent: l.agent,
          title: `Засах: ${l.title}`.slice(0, 300),
          detail: `Санал: ${feedback}\nref: ${l.ref ?? "-"}\n\nӨмнөх хувилбар:\n${(l.body ?? "").slice(0, 6000) || "(хоосон ирсэн)"}`,
          status: "todo",
          by: "orshikh",
          created_by: me.id,
        })),
      );
      if (add.error) throw new HttpError(500, add.error.message);
    }

    const up = await sb
      .from("office_logs")
      .update({
        status: body.action === "reject" ? "rejected" : body.action === "revise" ? "expired" : "approved",
        feedback,
        reviewed_at: now,
        reviewed_by: me.id,
        updated_at: now,
        ...(task ? { task_id: task.id } : {}),
      })
      .in("id", logs.map((l) => l.id))
      .eq("status", "pending")
      .select("id");
    if (up.error) throw new HttpError(500, up.error.message);
    return Response.json({ ok: true, decided: (up.data ?? []).map((r: { id: string }) => r.id), task });
  } catch (e) {
    return errorResponse(e);
  }
}
