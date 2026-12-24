import type { SupabaseClient } from "@supabase/supabase-js";
import type { OfficeSnapshot } from "@/lib/office/team";
import { isAdmin } from "@/lib/permissions";
import { aiConfigured } from "@/lib/server/ai";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";

const LOG_COLS = "id,agent,kind,title,link,ref,status,urgent,due,feedback,reviewed_at,task_id,created_at,updated_at";

/** Агентын оффисын төлөв. Админ: бүгд. Ажилтан: агентууд ба өөрийн өгсөн даалгавар. */
/** 3D оффисын «zuca.mn» самбарт: ZUCA Ops-ийн орой бүрийн синкээс нээлттэй ээлжтэй зуслангууд, нийт тоо */
async function zucaDocs(sb: SupabaseClient) {
  const [camps, shifts, meta] = await Promise.all([
    sb.from("camps").select("id,name,aimag,zuca_id,zuca_rating,zuca_shifts_open").not("zuca_id", "is", null),
    sb.from("zuca_shifts").select("camp_id,name,starts_at,price,is_open").eq("is_open", true).gte("starts_at", new Date().toISOString()).order("starts_at").limit(200),
    sb.from("app_meta").select("updated_at").eq("key", "zuca_sync").maybeSingle(),
  ]);
  if (camps.error || shifts.error) return [];
  const list = camps.data ?? [];
  const rated = list.filter((c) => c.zuca_rating);
  const next = new Map<string, { name: string; starts_at: string | null; price: number | null }>();
  (shifts.data ?? []).forEach((s) => !next.has(s.camp_id) && next.set(s.camp_id, s));
  const docs: { collection: string; id: string; data: unknown }[] = [
    {
      collection: "zuca",
      id: "site",
      data: {
        fetchedAt: meta.data?.updated_at ?? null,
        source: "https://www.zuca.mn",
        stats: { camps: list.length, parents: null, openCamps: next.size, rating: rated.length ? Math.round((rated.reduce((n, c) => n + Number(c.zuca_rating), 0) / rated.length) * 10) / 10 : null },
        news: [],
      },
    },
  ];
  let order = 0;
  for (const c of list) {
    const s = next.get(c.id);
    if (!s) continue;
    docs.push({ collection: "zucaCamps", id: c.id, data: { name: c.name, loc: c.aimag ?? "", ages: "", shift: `${s.name}${s.starts_at ? ` · ${s.starts_at.slice(5, 10).replace("-", "/")}` : ""}`, price: s.price ?? undefined, status: "open", order: order++ } });
  }
  return docs.slice(0, 60);
}

export async function GET(req: Request) {
  try {
    const { sb, me } = await requireMe();
    // Ажилтан: агентууд + өөрийн өгсөн даалгавар (RLS). Ноорог, тайланг RLS зөвхөн админд өгнө.
    const admin = isAdmin(me);
    // full=1: 3D оффисын хуудсанд — тайлангийн эх, хурлын төлөв, zuca.mn-ийн самбарын өгөгдөлтэй
    const full = new URL(req.url).searchParams.get("full") === "1";
    const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
    const [agents, pending, recent, tasks, decided, decidedLast] = await Promise.all([
      sb.from("office_agents").select("*").order("sort"),
      sb.from("office_logs").select(`${LOG_COLS},body`).eq("kind", "review").eq("status", "pending").order("urgent", { ascending: false }).order("created_at", { ascending: false }).limit(120),
      sb.from("office_logs").select((full ? `${LOG_COLS},body` : LOG_COLS) as "*").or("kind.neq.review,status.neq.pending").order("created_at", { ascending: false }).limit(full ? 50 : 80),
      sb.from("office_tasks").select("*").or(`status.neq.done,done_at.gte.${weekAgo}`).order("created_at", { ascending: false }).limit(200),
      sb.from("office_logs").select("id", { count: "exact", head: true }).eq("kind", "review").in("status", ["approved", "rejected"]).gte("reviewed_at", weekAgo),
      admin
        ? sb.from("office_logs").select(LOG_COLS).eq("kind", "review").not("reviewed_at", "is", null).order("reviewed_at", { ascending: false }).limit(30)
        : Promise.resolve({ data: [] }),
    ]);
    if (agents.error) {
      // 42P01 = хүснэгт байхгүй (schema v12 ажиллуулаагүй)
      if (agents.error.code === "42P01" || agents.error.code === "PGRST205" || /office_agents/.test(agents.error.message)) {
        return Response.json({ agents: [], pending: [], recent: [], tasks: [], ai: false, admin, me: me.id, decided7d: 0, needsSchema: true } satisfies OfficeSnapshot);
      }
      throw new HttpError(500, agents.error.message);
    }
    const err = [pending, recent, tasks].find((x) => x.error)?.error;
    if (err) throw new HttpError(500, err.message);
    let docs: { collection: string; id: string; data: unknown }[] | undefined;
    if (full) {
      const stored = await sb.from("office_docs").select("collection,id,data").in("collection", ["meeting", "analysis"]).limit(20);
      docs = [...(stored.data ?? []), ...(await zucaDocs(sb))];
    }
    return Response.json({
      docs,
      agents: agents.data,
      pending: pending.data,
      recent: recent.data,
      tasks: tasks.data,
      ai: aiConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      admin,
      me: me.id,
      decided7d: decided.count ?? 0,
      decided: decidedLast.data ?? [],
    } as OfficeSnapshot);
  } catch (e) {
    return errorResponse(e);
  }
}
