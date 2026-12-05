import { OFFICE_AGENTS, type OfficeAgentId } from "@/lib/office/roster";
import { isAdmin } from "@/lib/permissions";
import { AgentError } from "@/lib/server/ai";
import { adminClient, errorResponse, HttpError, requireMe } from "@/lib/server/context";
import { runOffice } from "@/lib/server/office";

export const maxDuration = 300;

/** Админ «Одоо ажиллуулах» дарахад агентуудыг гараар ажиллуулна */
export async function POST(req: Request) {
  try {
    const { me } = await requireMe();
    if (!isAdmin(me)) throw new HttpError(403, "Зөвхөн админ");
    const body = (await req.json().catch(() => ({}))) as { agents?: string[] };
    const ids = new Set(OFFICE_AGENTS.map((a) => a.id));
    const only = (body.agents ?? []).filter((a): a is OfficeAgentId => ids.has(a as OfficeAgentId));
    return Response.json(await runOffice(adminClient(), only));
  } catch (e) {
    if (e instanceof AgentError) return Response.json({ error: e.message }, { status: 400 });
    return errorResponse(e);
  }
}
