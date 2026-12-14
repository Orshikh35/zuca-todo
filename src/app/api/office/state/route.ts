import type { OfficeSnapshot } from "@/lib/office/team";
import { isAdmin } from "@/lib/permissions";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";

const LOG_COLS = "id,agent,kind,title,link,ref,status,urgent,due,feedback,reviewed_at,task_id,created_at,updated_at";

/** Агентын оффисын бүх төлөв: агентууд, хүлээгдэж буй ноорог (бүтэн эхтэй), сүүлийн тайлан, даалгавар, анализ */
export async function GET() {
  try {
    const { sb, me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
    const [agents, pending, recent, tasks, analysis, decided] = await Promise.all([
      sb.from("office_agents").select("*").order("sort"),
      sb.from("office_logs").select(`${LOG_COLS},body`).eq("kind", "review").eq("status", "pending").order("urgent", { ascending: false }).order("created_at", { ascending: false }).limit(120),
      sb.from("office_logs").select(LOG_COLS).or("kind.neq.review,status.neq.pending").order("created_at", { ascending: false }).limit(80),
      sb.from("office_tasks").select("*").or(`status.neq.done,done_at.gte.${weekAgo}`).order("created_at", { ascending: false }).limit(200),
      sb.from("office_docs").select("data,updated_at").eq("collection", "analysis").eq("id", "latest").maybeSingle(),
      sb.from("office_logs").select("id", { count: "exact", head: true }).eq("kind", "review").in("status", ["approved", "rejected"]).gte("reviewed_at", weekAgo),
    ]);
    if (agents.error) {
      // 42P01 = хүснэгт байхгүй (schema v12 ажиллуулаагүй)
      if (agents.error.code === "42P01" || agents.error.code === "PGRST205" || /office_agents/.test(agents.error.message)) {
        return Response.json({ agents: [], pending: [], recent: [], tasks: [], analysis: null, analysisAt: null, decided7d: 0, needsSchema: true } satisfies OfficeSnapshot);
      }
      throw new HttpError(500, agents.error.message);
    }
    const err = [pending, recent, tasks].find((x) => x.error)?.error;
    if (err) throw new HttpError(500, err.message);
    return Response.json({
      agents: agents.data,
      pending: pending.data,
      recent: recent.data,
      tasks: tasks.data,
      analysis: analysis.data?.data ?? null,
      analysisAt: analysis.data?.updated_at ?? null,
      decided7d: decided.count ?? 0,
    } as OfficeSnapshot);
  } catch (e) {
    return errorResponse(e);
  }
}
