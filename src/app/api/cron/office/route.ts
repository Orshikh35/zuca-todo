import { adminClient, errorResponse } from "@/lib/server/context";
import { runOffice } from "@/lib/server/office";
import { safeEqual } from "@/lib/server/telegram-link";

export const maxDuration = 300;

/**
 * Өглөө бүр (vercel.json → 22:00 UTC = 06:00 Улаанбаатар) AI оффисын 6 агент өдрийн тайлангаа бичнэ.
 * Агентууд зөвхөн уншина — санал нь /office хуудсанд админ баталсны дараа ажил болно.
 * Гараар: curl -H "Authorization: Bearer $CRON_SECRET" https://.../api/cron/office
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (process.env.OFFICE_ENABLED === "0") return Response.json({ skipped: "OFFICE_ENABLED=0" });
  try {
    return Response.json(await runOffice(adminClient()));
  } catch (e) {
    return errorResponse(e);
  }
}
