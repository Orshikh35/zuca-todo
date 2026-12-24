import { isAdmin } from "@/lib/permissions";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";

/** Нэг агентын сүүлийн 14 хоногийн ажил: тайлан, ноорог, дуусгасан ажил. Тайлан, ноорогийг зөвхөн админ харна (RLS). */
export async function GET(req: Request) {
  try {
    const { sb, me } = await requireMe();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new HttpError(400, "id шаардлагатай");
    const since = new Date(Date.now() - 14 * 86400_000).toISOString();
    const none = Promise.resolve({ data: [], error: null });
    const admin = isAdmin(me);
    const [reports, drafts, done] = await Promise.all([
      admin ? sb.from("office_logs").select("*").eq("agent", id).eq("kind", "report").order("created_at", { ascending: false }).limit(14) : none,
      admin
        ? sb.from("office_logs").select("id,agent,kind,title,link,ref,status,urgent,due,feedback,reviewed_at,task_id,created_at,updated_at").eq("agent", id).eq("kind", "review").gte("created_at", since).order("created_at", { ascending: false }).limit(60)
        : none,
      sb.from("office_tasks").select("*").eq("agent", id).eq("status", "done").gte("done_at", since).order("done_at", { ascending: false }).limit(60),
    ]);
    const err = [reports, drafts, done].find((x) => x.error)?.error;
    if (err) throw new HttpError(500, err.message);
    return Response.json({ reports: reports.data, drafts: drafts.data, done: done.data });
  } catch (e) {
    return errorResponse(e);
  }
}
