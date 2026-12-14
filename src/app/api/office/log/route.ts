import { isAdmin } from "@/lib/permissions";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";

/** Нэг тайлан/ноорогийн бүтэн эх — жагсаалтыг хөнгөн байлгахын тулд тусад нь татна */
export async function GET(req: Request) {
  try {
    const { sb, me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new HttpError(400, "id шаардлагатай");
    const { data, error } = await sb.from("office_logs").select("*").eq("id", id).maybeSingle();
    if (error) throw new HttpError(500, error.message);
    if (!data) throw new HttpError(404, "Олдсонгүй");
    return Response.json({ log: data });
  } catch (e) {
    return errorResponse(e);
  }
}
