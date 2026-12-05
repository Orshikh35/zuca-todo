import { shiftDate, todayIn } from "@/lib/agent/digest";
import { officeAgent, type AgentReport } from "@/lib/office/roster";
import { isAdmin } from "@/lib/permissions";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";
import { notifyAssignee } from "@/lib/server/task-notify";
import type { Task } from "@/lib/types";

/**
 * Агентын саналыг админ «Ажил болгох» эсвэл «Алгасах».
 * Ажлыг админы session-ээр (RLS) үүсгэнэ — агент өөрөө ажил үүсгэх эрхгүй.
 */
export async function POST(req: Request) {
  try {
    const { sb, me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const body = (await req.json().catch(() => ({}))) as { report_id?: string; index?: number; action?: "create" | "dismiss" };
    if (!body.report_id || typeof body.index !== "number" || !["create", "dismiss"].includes(body.action ?? "")) {
      throw new HttpError(400, "report_id, index, action шаардлагатай");
    }
    const { data: rep, error } = await sb.from("agent_reports").select("*").eq("id", body.report_id).maybeSingle();
    if (error) throw new HttpError(500, error.message);
    if (!rep) throw new HttpError(404, "Тайлан олдсонгүй");
    const report = rep as AgentReport;
    const proposals = [...report.proposals];
    const p = proposals[body.index];
    if (!p) throw new HttpError(404, "Санал олдсонгүй");
    if (p.status && p.status !== "open") throw new HttpError(409, "Энэ саналыг аль хэдийн шийдсэн");

    let task: Task | null = null;
    if (body.action === "create") {
      const due = shiftDate(todayIn(), p.due_in_days ?? 3);
      const who = officeAgent(report.agent);
      const ins = await sb
        .from("tasks")
        .insert({
          title: p.title,
          description: `${p.description}\n\nAI оффис · ${who ? `${who.name} (${who.role})` : report.agent} ${report.run_date}-ны тайлангаас санал болгосон.`,
          priority: p.priority,
          status: "todo",
          assignee_id: p.assignee_id || null,
          camp_id: p.camp_id || null,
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
      proposals[body.index] = { ...p, status: "created", task_id: task.id };
      await notifyAssignee(sb, task, { actorId: me.id, actorName: me.full_name });
    } else {
      proposals[body.index] = { ...p, status: "dismissed" };
    }
    const up = await sb.from("agent_reports").update({ proposals }).eq("id", report.id);
    if (up.error) throw new HttpError(500, up.error.message);
    return Response.json({ ok: true, task, proposals });
  } catch (e) {
    return errorResponse(e);
  }
}
