import { shiftDate, todayIn } from "@/lib/agent/digest";
import type { OfficeLog } from "@/lib/office/team";
import { isAdmin } from "@/lib/permissions";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";
import { notifyAssignee } from "@/lib/server/task-notify";
import type { Task } from "@/lib/types";

type Action = "approve" | "reject" | "task";

/**
 * Ноорог шийдэх: зөвшөөрөх / татгалзах (санал бичиж болно) / ZUCA Ops-ийн ажил болгож ажилтанд оноох (assignee_id).
 * ids-ээр олныг нэг дор шийднэ. Шийдвэр, санал нь агентын дараагийн ажиллагаанд очно (office_brief).
 * Зөвшөөрсөн ч гадагш юу ч автоматаар явахгүй — илгээх, нийтлэхийг хүн өөрөө хийнэ.
 */
export async function POST(req: Request) {
  try {
    const { sb, me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const body = (await req.json().catch(() => ({}))) as { ids?: string[]; action?: Action; feedback?: string; assignee_id?: string | null };
    const ids = (body.ids ?? []).filter((x) => typeof x === "string").slice(0, 100);
    if (!ids.length || !["approve", "reject", "task"].includes(body.action ?? "")) throw new HttpError(400, "ids, action шаардлагатай");
    const feedback = (body.feedback ?? "").trim().slice(0, 2000) || null;
    const now = new Date().toISOString();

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

    const up = await sb
      .from("office_logs")
      .update({
        status: body.action === "reject" ? "rejected" : "approved",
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
