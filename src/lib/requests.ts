import { CHECK_TAG } from "./intake";
import type { Task, ZucaShift } from "./types";

/** Гараар үүсгэсэн ажилд энэ шошгыг тавьбал «Хариу хүлээж буй захиалга» хэсэгт гарна */
export const REQUEST_TAG = "захиалга";
/** Ойрын хэдэн хоногт эхлэх ээлжийг анхааруулах */
export const SOON_DAYS = 10;
const LOW_FILL = 0.25;

/** Эцэг эх, сургуулиас ирсэн хүсэлт эсэх: /api/intake-ээс үүссэн эсвэл #захиалга шошготой */
export const isRequest = (t: Pick<Task, "source" | "tags">) =>
  t.source === "intake" || t.tags.some((x) => x.trim().toLowerCase() === REQUEST_TAG);

/** Туршилт, буруу мэдээлэл байж магадгүй хүсэлт */
export const isDoubtful = (t: Pick<Task, "tags">) => t.tags.includes(CHECK_TAG);

/** Хариу хүлээж буй хүсэлтүүд: сэжигтэй нь хамгийн сүүлд, эхлээгүй нь эхэнд, дотроо удаан хүлээсэн нь эхэнд */
export function openRequests(tasks: Task[]) {
  return tasks
    .filter((t) => t.status !== "done" && isRequest(t))
    .sort((a, b) => Number(isDoubtful(a)) - Number(isDoubtful(b)) || Number(a.status !== "todo") - Number(b.status !== "todo") || a.created_at.localeCompare(b.created_at));
}

/** Ирснээс хойш хэдэн хоног болсон (орон нутгийн хуанлийн өдрөөр) */
export function waitingDays(createdAt: string, now = new Date()) {
  const c = new Date(createdAt);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((day(now) - day(c)) / 86_400_000));
}

/** Тайлбараас холбогдох утас: «утас 86300006», «Утас: 8630-0006» */
export function phoneIn(text: string | null | undefined) {
  const m = /(?:утас|phone)\D{0,12}(\d{4})[\s-]?(\d{4})(?!\d)/iu.exec(text ?? "");
  return m ? m[1] + m[2] : null;
}

/** Холбоо барих маягтаар ирсэн хүсэлтийн хэрэглэгчийн бичсэн мессеж (lib/intake.ts-ийн тайлбарын бүтэц) */
export function messageIn(description: string | null | undefined) {
  const m = /^\[zuca\.mn · Холбоо барих\][\s\S]*?\n\n([\s\S]+?)(?:\n\nТуршилт эсвэл буруу мэдээлэл|$(?![\s\S]))/mu.exec(description ?? "");
  return m ? m[1].replace(/\s+/g, " ").trim() : null;
}

/** Ойрын өдрүүдэд эхлэх, дүүргэлт сул хоноглох ээлжүүд */
export function weakShifts(shifts: ZucaShift[], now = new Date()) {
  const from = now.getTime();
  const to = from + SOON_DAYS * 86_400_000;
  const soon = shifts.filter((s) => {
    const at = s.starts_at ? Date.parse(s.starts_at) : NaN;
    return s.is_open && !s.is_day && s.capacity > 0 && at >= from && at <= to;
  });
  const weak = soon.filter((s) => s.booked / s.capacity < LOW_FILL);
  return {
    count: weak.length,
    booked: weak.reduce((n, s) => n + s.booked, 0),
    capacity: weak.reduce((n, s) => n + s.capacity, 0),
  };
}
