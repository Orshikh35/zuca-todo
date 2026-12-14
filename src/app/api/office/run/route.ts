import { isAdmin } from "@/lib/permissions";
import { AgentError } from "@/lib/server/ai";
import { adminClient, errorResponse, HttpError, requireMe } from "@/lib/server/context";
import { runTeam, TEAM_IDS } from "@/lib/server/office-team";

export const maxDuration = 300;

/** Админ «Ажиллуулах» дарахад сонгосон агентуудыг (эсвэл бүгдийг) одоо ажиллуулна. 1-2 минут болно. */
export async function POST(req: Request) {
  try {
    const { me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const body = (await req.json().catch(() => ({}))) as { agents?: string[] };
    const only = (body.agents ?? []).filter((a) => TEAM_IDS.includes(a));
    return Response.json(await runTeam(adminClient(), only));
  } catch (e) {
    if (e instanceof AgentError) return Response.json({ error: e.message }, { status: 400 });
    return errorResponse(e);
  }
}
