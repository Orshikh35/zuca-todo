import { adminClient, errorResponse } from "@/lib/server/context";
import { runTeam } from "@/lib/server/office-team";
import { safeEqual } from "@/lib/server/telegram-link";

export const maxDuration = 300;

/**
 * Өглөө бүр (vercel.json → 22:00 UTC = 06:00 Улаанбаатар) оффисын 12 агент ажиллана.
 * Агентууд юу ч илгээхгүй — ноорог нь /office хуудсанд админы шийдвэрийг хүлээнэ.
 * Гараар: curl -H "Authorization: Bearer $CRON_SECRET" https://.../api/cron/office
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (process.env.OFFICE_ENABLED === "0") return Response.json({ skipped: "OFFICE_ENABLED=0" });
  try {
    return Response.json(await runTeam(adminClient()));
  } catch (e) {
    return errorResponse(e);
  }
}
