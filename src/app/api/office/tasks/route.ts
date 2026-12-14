import { isAdmin } from "@/lib/permissions";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";

async function admin() {
  const ctx = await requireMe();
  if (!isAdmin(ctx.me)) throw new HttpError(403, "Зөвхөн админ");
  return ctx;
}

/** Агентад даалгавар өгөх. Агент дараагийн ажиллагаандаа (office_brief) хамгийн түрүүнд үүнийг авна. */
export async function POST(req: Request) {
  try {
    const { sb, me } = await admin();
    const body = (await req.json().catch(() => ({}))) as { agent?: string; title?: string; detail?: string };
    const title = (body.title ?? "").trim().slice(0, 300);
    if (!body.agent || !title) throw new HttpError(400, "agent, title шаардлагатай");
    const id = `t-${body.agent}-${Date.now().toString(36)}`;
    const { data, error } = await sb
      .from("office_tasks")
      .insert({ id, agent: body.agent, title, detail: (body.detail ?? "").trim().slice(0, 4000), by: "orshikh", created_by: me.id })
      .select()
      .single();
    if (error) throw new HttpError(error.code === "23503" ? 400 : 500, error.code === "23503" ? "Агент олдсонгүй" : error.message);
    return Response.json({ task: data });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Даалгаврын төлөв солих (жишээ нь агент хийсэн ажлыг хааж, эсвэл буцааж нээх) */
export async function PATCH(req: Request) {
  try {
    const { sb } = await admin();
    const body = (await req.json().catch(() => ({}))) as { id?: string; status?: string };
    if (!body.id || !["todo", "doing", "done"].includes(body.status ?? "")) throw new HttpError(400, "id, status шаардлагатай");
    const now = new Date().toISOString();
    const { data, error } = await sb
      .from("office_tasks")
      .update({ status: body.status, done_at: body.status === "done" ? now : null, updated_at: now })
      .eq("id", body.id)
      .select()
      .maybeSingle();
    if (error) throw new HttpError(500, error.message);
    if (!data) throw new HttpError(404, "Даалгавар олдсонгүй");
    return Response.json({ task: data });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Эхлээгүй даалгаврыг цуцлах */
export async function DELETE(req: Request) {
  try {
    const { sb } = await admin();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new HttpError(400, "id шаардлагатай");
    const { data, error } = await sb.from("office_tasks").delete().eq("id", id).eq("status", "todo").select("id");
    if (error) throw new HttpError(500, error.message);
    if (!data?.length) throw new HttpError(409, "Эхэлсэн даалгаврыг цуцлах боломжгүй");
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
