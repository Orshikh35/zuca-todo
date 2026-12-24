import type { OfficeLog } from "./team";

/**
 * Агентын тайланг уншихад амар хэлбэрт оруулна: нэг гол өгүүлбэр, цөөн баримт, дараа хийх зүйл.
 * Шинэ тайлан мөр мөрөөр (гол өгүүлбэр, дараа нь баримтууд) ирдэг; хуучин нь нэг урт догол мөр — өгүүлбэрээр салгана.
 */
export interface ParsedReport {
  headline: string;
  points: string[];
  next: { title: string; why: string }[];
}

/** Уншигчид хэрэггүй дотоод ажиллагааны өгүүлбэр («ноорог нэмэх эрх байхгүй», «шинэ даалгавар ирээгүй») */
const NOISE = /даалгавар ирээгүй|ноорог (нэмэх|бичих) эрх|эрх өнөөдөр байхгүй|draft_slots/i;

function sentences(text: string): string[] {
  // «1) … 2) … 3) …» жагсаалт бол дугаараар, бусад үед өгүүлбэрээр
  const numbered = text.split(/\s*(?:^|\s)\d\)\s+/).map((s) => s.trim()).filter(Boolean);
  if (numbered.length >= 3) return numbered;
  return text
    .split(/(?<=[.!?])\s+(?=[«"„]?[А-ЯӨҮЁA-Z\d])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseReport(text: string): ParsedReport {
  const [head, tail = ""] = text.split(/\n+Дараа хийх:\s*\n/);
  const next = tail
    .split("\n")
    .map((l) => l.replace(/^[•\-]\s*/, "").trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(" — ");
      return i < 0 ? { title: l, why: "" } : { title: l.slice(0, i), why: l.slice(i + 3) };
    });
  const lines = head.split("\n").map((l) => l.replace(/^[•\-]\s*/, "").trim()).filter(Boolean);
  const all = lines.length > 1 ? lines : sentences(lines[0] ?? "");
  const useful = all.filter((s) => !NOISE.test(s));
  // «Миний 6 ноорог шийдвэр хүлээж байна» — тоо нь мөрийн баруун талд байгаа тул гол өгүүлбэр болгохгүй
  const own = (s: string) => /^Миний \d+ /.test(s);
  const list = useful.length ? [...useful.filter((s) => !own(s)), ...useful.filter(own)] : all;
  // «Өнөөдрийн хамгийн чухал 3 зүйл:» гэх мэт оршил нь гол өгүүлбэр биш
  const body = list.length > 1 && /:$/.test(list[0]) ? list.slice(1) : list;
  // «Таван даалгаврыг хянав.» шиг хэт товч өгүүлбэр юу болсныг хэлдэггүй — дараагийнх нь гол өгүүлбэр болно
  const at = Math.max(0, body.findIndex((s) => s.length >= 28));
  return { headline: body[at] ?? "", points: body.filter((_, i) => i !== at), next };
}

/** «1-р», «ZUCA-гийн» мөрийн төгсгөлд зураасаараа тасрахгүй */
export const noBreak = (s: string) => s.replace(/-(?=[а-яөүё])/g, "-\u2060");

/** Ноорогийн гарчгийн өмнөх төрлийг салгана: «FB/IG пост: Номт…» → Пост · Номт… */
const TYPES: [RegExp, string][] = [
  [/^FB\/IG пост:\s*/i, "Пост"],
  [/^Дизайны бриф:\s*/i, "Дизайны бриф"],
  [/^Дэлгэцийн тодорхойлолт:\s*/i, "Дэлгэц"],
  [/^Тодорхойлолт:\s*/i, "Тодорхойлолт"],
  [/^Шийдвэр хэрэгтэй:\s*/i, "Асуулт"],
  [/^Хэвлэлийн мэдээ:\s*/i, "Хэвлэлийн мэдээ"],
  [/^(Түншид явуулах (албан )?захидал):\s*/i, "Захидал"],
];
export function splitTitle(title: string): { type: string; title: string } {
  const t = title.replace(/^ЯАРАЛТАЙ:\s*/i, "");
  for (const [re, type] of TYPES)
    if (re.test(t)) {
      const rest = t.replace(re, "");
      return { type, title: rest.charAt(0).toUpperCase() + rest.slice(1) };
    }
  return { type: "", title: t || "Гарчиггүй ноорог" };
}

/** Улаанбаатарын өдөр (YYYY-MM-DD) */
export const ubDay = (iso: string | number | Date) => new Date(new Date(iso).getTime() + 8 * 3600_000).toISOString().slice(0, 10);

export function dayLabel(day: string) {
  const today = ubDay(Date.now());
  if (day === today) return "Өнөөдөр";
  if (day === ubDay(Date.now() - 86400_000)) return "Өчигдөр";
  return `${Number(day.slice(5, 7))}-р сарын ${Number(day.slice(8, 10))}`;
}

/** Хянах дараалал: хугацаа нь ойр нь эхэнд. Хугацаа өнгөрсөн ноорог өөрөө хаагддаг тул «өнөөдөр дуусна» нь хамгийн чухал. */
export function dueGroup(l: OfficeLog): "today" | "soon" | "later" {
  if (!l.due) return l.urgent ? "soon" : "later";
  const days = Math.round((Date.parse(l.due) - Date.parse(ubDay(Date.now()))) / 86400_000);
  return days <= 0 ? "today" : days <= 3 ? "soon" : "later";
}
export const GROUP_LABEL = { today: "Өнөөдөр дуусна", soon: "3 хоногийн дотор", later: "Дараа" } as const;
export function sortQueue(list: OfficeLog[]) {
  const rank = { today: 0, soon: 1, later: 2 };
  return [...list].sort(
    (a, b) =>
      rank[dueGroup(a)] - rank[dueGroup(b)] ||
      Number(b.urgent) - Number(a.urgent) ||
      (a.due ?? "9").localeCompare(b.due ?? "9") ||
      b.created_at.localeCompare(a.created_at),
  );
}

/** Ноорог доторх «[Орших: нас]» — хүний бөглөх хоосон зай */
export const BLANK = /\[Орших:?\s*([^\]]*)\]/g;

/** Бөглөсөн хариуг эх бичвэрт орлуулна. Хоосон үлдээснийг хэвээр нь үлдээнэ. */
export function fillBlanks(body: string, answers: Record<number, string>) {
  let i = 0;
  return body.replace(BLANK, (m) => answers[i++]?.trim() || m);
}

/** Бөглөсөн хариуг агентад очих санал болгоно: аль хоосон зайд юу гэж хариулсан */
export function blankNotes(body: string, answers: Record<number, string>) {
  let i = 0;
  const out: string[] = [];
  for (const m of body.matchAll(BLANK)) {
    const a = answers[i++]?.trim();
    if (!a) continue;
    const named = m[1].replace(/[.…\s]/g, "") ? m[1].trim() : "";
    const before = body.slice(0, m.index).split("\n").pop()!.replace(BLANK, "").trim();
    out.push(`${(named || before || "Хариу").slice(-120)} → ${a}`);
  }
  return out.join("\n");
}
