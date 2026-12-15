import { z } from "zod";

/**
 * Постерын тодорхойлолт. Энхжин (контент дизайнер) бриф бичихдээ үүнийг бөглөнө,
 * /api/office/poster үүгээр бэлэн зураг (PNG) гаргана. Загвар: том гарчиг, огнооны дугуй наалт,
 * ZUCA баавгай, брэндийн цэнхэр дэвсгэр, цөөн үгтэй картууд.
 */
export const PosterSpecSchema = z.object({
  theme: z.enum(["day", "night"]).describe("day = цайвар цэнхэр (өдөр), night = хар хөх (үдэш, шинэ жил)"),
  line1: z.string().describe("Гарчгийн 1-р мөр, ТОМ ҮСГЭЭР, 12 тэмдэгтээс богино (ж.нь ӨВЛИЙН)"),
  line2: z.string().describe("Гарчгийн 2-р мөр, ТОМ ҮСГЭЭР, 12 тэмдэгтээс богино (ж.нь АМРАЛТ)"),
  tag: z.string().describe("Гарчгийн доорх улбар шар наалт, ТОМ ҮСГЭЭР, 14 тэмдэгтээс богино (ж.нь ЗУСЛАНГУУД). Хэрэггүй бол хоосон"),
  badge_top: z.string().describe("Дугуй наалтын том бичиг: огноо эсвэл тоо, 6 тэмдэгтээс богино (ж.нь 12/20)"),
  badge_bottom: z.string().describe("Дугуй наалтын жижиг бичиг, 12 тэмдэгтээс богино (ж.нь -оос эхэлнэ)"),
  items: z
    .array(
      z.object({
        name: z.string().describe("Зуслан эсвэл ээлжийн нэр, 30 тэмдэгтээс богино"),
        meta: z.string().describe("Огноо, хугацаа, 24 тэмдэгтээс богино (ж.нь 1-р ээлж · 12/20)"),
        price: z.string().describe("Үнэ, өгөгдөлд байгаа бол (ж.нь 560,000₮). Байхгүй бол хоосон"),
        star: z.boolean().describe("Өгөгдөлд 5 одтой үнэлгээтэй бол true"),
      }),
    )
    .describe("2-5 мөр. Зөвхөн өгөгдөлд байгаа зуслан, огноо, үнэ"),
  cta: z.string().describe("Доод товчны бичиг, 28 тэмдэгтээс богино (ж.нь zuca.mn-ээс бүртгүүлээрэй)"),
});
export type PosterSpec = z.infer<typeof PosterSpecSchema>;

const cut = (s: string, n: number) => s.replace(/\s+/g, " ").trim().slice(0, n);

/** Загвар эвдрэхээс сэргийлж урт бичвэрийг тайрч, мөрийн тоог хязгаарлана */
export function normalizePoster(p: PosterSpec): PosterSpec {
  return {
    theme: p.theme === "night" ? "night" : "day",
    line1: cut(p.line1, 14),
    line2: cut(p.line2, 14),
    tag: cut(p.tag, 16),
    badge_top: cut(p.badge_top, 7),
    badge_bottom: cut(p.badge_bottom, 14),
    items: p.items.slice(0, 5).map((i) => ({ name: cut(i.name, 34), meta: cut(i.meta, 28), price: cut(i.price, 18), star: Boolean(i.star) })),
    cta: cut(p.cta, 32),
  };
}

export const POSTER_SIZES = { ig: [1080, 1350], story: [1080, 1920] } as const;
export type PosterSize = keyof typeof POSTER_SIZES;
export const isPosterLink = (u: string | null | undefined) => Boolean(u && /\/api\/office\/poster\?/.test(u));
