import { createHmac, timingSafeEqual } from "node:crypto";
import { normalizePoster, PosterSpecSchema, type PosterSize, type PosterSpec } from "../office/poster";

/**
 * Постерын холбоос нь төлөвгүй: тодорхойлолт нь URL дотроо (base64url), гарын үсэгтэй.
 * Гарын үсэггүй хүсэлтийг зурахгүй тул гаднын хүн энэ хаягаар дурын зураг гаргуулж чадахгүй.
 * Нууц: POSTER_SECRET, байхгүй бол CRON_SECRET.
 */
const secret = () => process.env.POSTER_SECRET || process.env.CRON_SECRET || "";
const sign = (d: string) => createHmac("sha256", secret()).update(d).digest("base64url");

/** Бэлэн зургийн https хаяг. Нууц эсвэл APP_URL (https) тохируулаагүй бол null */
export function posterLink(spec: PosterSpec, size: PosterSize = "ig"): string | null {
  const base = (process.env.APP_URL || "").replace(/\/$/, "");
  if (!secret() || !/^https:\/\//.test(base)) return null;
  const d = Buffer.from(JSON.stringify(normalizePoster(spec)), "utf8").toString("base64url");
  return `${base}/api/office/poster?size=${size}&d=${d}&s=${sign(d)}`;
}

/** URL-ийн d, s-ээс тодорхойлолтыг сэргээнэ. Гарын үсэг буруу эсвэл бүтэц буруу бол null */
export function readPoster(d: string | null, s: string | null): PosterSpec | null {
  if (!d || !s || !secret() || d.length > 6000) return null;
  const want = Buffer.from(sign(d));
  const got = Buffer.from(s);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const parsed = PosterSpecSchema.safeParse(JSON.parse(Buffer.from(d, "base64url").toString("utf8")));
    return parsed.success ? normalizePoster(parsed.data) : null;
  } catch {
    return null;
  }
}
