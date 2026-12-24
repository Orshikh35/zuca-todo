/**
 * Гаднаас ирсэн хүсэлтийг (zuca.mn, имэйл г.м.) ажил болгох дүрэм.
 *
 * Гол зарчим: хэрэглэгчийн бичсэнийг ӨӨРЧЛӨХГҮЙ. Гарчиг, тайлбарыг AI биш, энэ файлын тогтмол дүрэм гаргана —
 * таамаг, зохиомол хугацаа, өөр хүсэлтийн мэдээлэл холилдохгүй.
 */

/** Туршилт, буруу мэдээлэл байж магадгүй ажлын шошго */
export const CHECK_TAG = "шалгах";

export type IntakeKind = "contact" | "booking" | "rating" | "error" | "ping" | "other";

export interface IntakeTask {
  kind: IntakeKind;
  title: string;
  description: string;
  priority: "urgent" | "high" | "medium";
  /** zuca.mn өөрөө илгээсэн зуслангийн нэр. Чөлөөт бичвэрээс таамаглахгүй */
  camp: string | null;
  /** Сэжигтэй шинжүүд — хоосон бол илэрсэнгүй (үнэн гэсэн баталгаа биш) */
  doubts: string[];
}

const KINDS: Record<string, IntakeKind> = {
  "Холбоо барих": "contact",
  "Сургуулийн захиалга": "booking",
  "Бага үнэлгээ": "rating",
  "Системийн алдаа": "error",
  "Холболтын тест": "ping",
};

const cut = (s: string, n: number) => {
  const x = s.replace(/\s+/g, " ").trim();
  return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x;
};

/** «Нэр: утга» мөрийн утга */
const field = (text: string, name: string) => new RegExp(`^${name}:[ \\t]*(.+)$`, "mu").exec(text)?.[1].trim() ?? "";

export function phoneDoubt(phone: string): string | null {
  const d = phone.replace(/[\s()-]/g, "").replace(/^\+?976(?=\d{8}$)/, "");
  if (!d || d === "—") return null;
  // Гадаад дугаар байж болох тул «+»-тэйг шүүхгүй
  if (d.startsWith("+")) return null;
  if (!/^[5-9]\d{7}$/.test(d)) return "утасны дугаар Монголын 8 оронтой дугаар биш";
  if (/^(\d)\1+$/.test(d) || /^(\d\d)\1{3}$/.test(d)) return "утасны дугаар нэг тоо давтсан";
  return null;
}

const NO_VOWEL = /^[bcdfghjklmnpqrstvwxzбвгджзйклмнпрстфхцчшщ]+$/iu;

export function nameDoubt(name: string): string | null {
  if (!name) return null;
  if (/[^\p{L}\p{M}\s.,'’"«»()/-]/u.test(name)) return "нэрэнд үсэг биш тэмдэгт орсон";
  const letters = name.replace(/[^\p{L}]/gu, "");
  if (letters.length >= 4 && NO_VOWEL.test(letters)) return "нэр санамсаргүй үсэг шиг байна";
  return null;
}

export function emailDoubt(email: string): string | null {
  const local = email.split("@")[0]?.replace(/[^a-z]/gi, "") ?? "";
  return local.length >= 6 && NO_VOWEL.test(local) ? "имэйл санамсаргүй үсэг шиг байна" : null;
}

const TESTY = /^(?:test(?:ing)?|тест|туршилт|asdf\w*|qwer\w*|(?:hi|hello)(?:\s+(?:hi|hello))*)[\s.!?]*$/iu;

export function parseIntake(body: string): IntakeTask {
  const text = body.replace(/\r\n/g, "\n").trim();
  const head = /^\[zuca\.mn · ([^\]\n]+)\]\n?/u.exec(text);
  const kind: IntakeKind = head ? KINDS[head[1].trim()] ?? "other" : "other";
  const rest = head ? text.slice(head[0].length) : text;
  const raw = `Ирсэн мэдээлэл (хэрэглэгчийн бичсэнээр):\n${text}`;
  const base = { kind, description: raw, camp: null, doubts: [] as string[] };

  if (kind === "contact") {
    // Маягтын талбарууд эхний хоосон мөр хүртэл; түүнээс хойших нь хэрэглэгчийн мессеж
    const gap = rest.indexOf("\n\n");
    const form = gap < 0 ? rest : rest.slice(0, gap);
    const message = gap < 0 ? "" : rest.slice(gap + 2).trim();
    const subject = field(form, "Сэдэв");
    const name = field(form, "Нэр");
    return {
      ...base,
      title: `zuca.mn хүсэлт: ${cut(subject || "сэдэвгүй", 60)} · ${cut(name || "нэргүй", 60)}`,
      priority: /төлбөр|захиалга/iu.test(subject) ? "high" : "medium",
      doubts: [
        phoneDoubt(field(form, "Утас")),
        nameDoubt(name),
        emailDoubt(field(form, "Имэйл")),
        TESTY.test(name) || TESTY.test(message) ? "туршилтын бичвэр шиг байна" : null,
      ].filter((x): x is string => !!x),
    };
  }

  if (kind === "booking") {
    const camp = field(rest, "Зуслан") || null;
    // «Сургууль: {нэр}, {анги} · {тоо} хүүхэд», «Багш: {нэр} ({тушаал}), утас {дугаар}»
    const school = field(rest, "Сургууль").replace(/ · \d+ хүүхэд$/u, "");
    const teacher = /^(.*?)(?: \([^()]*\))?, утас (.*)$/u.exec(field(rest, "Багш"));
    return {
      ...base,
      title: `Сургуулийн захиалга, төлбөр шалгаагүй: ${cut(camp ?? "зуслан тодорхойгүй", 60)} · ${cut(school || "сургууль тодорхойгүй", 60)}`,
      description: `${raw}\n\nАнхаар: zuca.mn үүнийг нэхэмжлэх үүсмэгц, төлбөр төлөхөөс өмнө илгээдэг. Төлбөр орсон эсэхийг эхлээд шалгана.`,
      priority: "high",
      camp,
      doubts: [phoneDoubt(teacher?.[2] ?? ""), nameDoubt(teacher?.[1] ?? ""), TESTY.test(school) ? "туршилтын бичвэр шиг байна" : null].filter(
        (x): x is string => !!x,
      ),
    };
  }

  // Доорх төрлүүдэд зуслангийн мөрийг /api/intake хамгийн сүүлд нэмдэг
  const camp = /(?:^|\n)Зуслан: ([^\n]+)$/u.exec(rest)?.[1].trim() ?? null;
  if (kind === "rating") return { ...base, title: `Бага үнэлгээ: ${cut(camp ?? "зуслан тодорхойгүй", 80)}`, priority: "high", camp };
  if (kind === "error") return { ...base, title: `zuca.mn системийн алдаа: ${cut(rest.split("\n")[0] ?? "", 120)}`, priority: "urgent" };

  const first = field(rest, "Гарчиг") || rest.split("\n").find((l) => l.trim()) || "агуулгагүй";
  return { ...base, title: `Ирсэн хүсэлт: ${cut(first, 100)}`, priority: "medium", camp };
}

/** Ажлын тайлбар: эх бичвэр + сэжигтэй шинж */
export const describeIntake = (t: IntakeTask) =>
  t.doubts.length ? `${t.description}\n\nТуршилт эсвэл буруу мэдээлэл байж магадгүй: ${t.doubts.join("; ")}.` : t.description;

/**
 * Оффисын агентуудад (Claude) өгөх нэр: хүний нэр, сургууль, хэрэглэгчийн бичвэргүй.
 * Гарчгийн « · »-оос хойших хэсэг болон чөлөөт бичвэрийг хасна.
 */
export function intakeLabel(title: string) {
  if (title.startsWith("Ирсэн хүсэлт:")) return "Ирсэн хүсэлт";
  return title.split(" · ")[0];
}
