import { isAdmin } from "@/lib/permissions";
import { aiConfigured, AI_MODEL } from "@/lib/server/ai";
import { errorResponse, HttpError, requireMe } from "@/lib/server/context";

/** Сүүлийн тайлангууд (зөвхөн админ, RLS-ээр давхар хамгаалагдсан) */
export async function GET() {
  try {
    const { sb, me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const { data, error } = await sb.from("agent_reports").select("*").order("created_at", { ascending: false }).limit(60);
    if (error) {
      // 42P01 = хүснэгт байхгүй (schema v11 ажиллуулаагүй)
      if (error.code === "42P01" || /agent_reports/.test(error.message)) {
        return Response.json({ reports: [], needsSchema: true, ai: aiConfigured(), model: AI_MODEL });
      }
      throw new HttpError(500, error.message);
    }
    return Response.json({
      reports: data,
      ai: aiConfigured(),
      model: AI_MODEL,
      cron: Boolean(process.env.CRON_SECRET),
      serviceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
