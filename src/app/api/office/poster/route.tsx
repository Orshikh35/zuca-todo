import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { POSTER_SIZES, type PosterSize, type PosterSpec } from "@/lib/office/poster";
import { readPoster } from "@/lib/server/poster";

export const runtime = "nodejs";

/**
 * Энхжингийн постерын тодорхойлолтоос бэлэн зураг (PNG) гаргана.
 * GET /api/office/poster?size=ig|story&d=<тодорхойлолт>&s=<гарын үсэг> — холбоосыг posterLink() үүсгэнэ.
 * Фонт (Nunito, OFL) ба баавгайн зураг репо дотроос уншигдана; гадагш хүсэлт явуулахгүй.
 */
const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
let assets: Promise<{ fonts: { name: string; data: Buffer; weight: 700 | 900; style: "normal" }[]; bear: string; mark: string }> | null = null;
const loadAssets = () =>
  (assets ??= (async () => {
    // Нэг жин = нэг файл (латин + кирилл + монгол Ө, Ү + ₮ нэгтгэсэн)
    const fonts = await Promise.all(([700, 900] as const).map(async (weight) => ({ name: "Nunito", data: await readFile(path.join(FONT_DIR, `nunito-${weight}.ttf`)), weight, style: "normal" as const })));
    const uri = async (f: string) => `data:image/png;base64,${(await readFile(path.join(process.cwd(), "public/brand", f))).toString("base64")}`;
    return { fonts, bear: await uri("bear-wave.png"), mark: await uri("wordmark.png") };
  })());

const INK = "#0E1B3D";
const BLUE = "#1554D1";
const CORAL = "#FF5A36";
const SUN = "#FFD23F";
const SHADOW = "rgba(6,23,63,.45)";
const SNOW: [number, number, number][] = [[90, 60, 10], [300, 30, 7], [610, 90, 12], [980, 60, 9], [1010, 330, 7], [40, 440, 8], [470, 480, 6], [930, 900, 10], [760, 40, 6], [420, 250, 8]];

/** Гарчгийн үсгийн хэмжээ: урт үг багтахаар жижгэрнэ */
const fit = (text: string, max: number, width: number) => Math.round(Math.min(max, width / (Math.max(1, text.length) * 0.74)));

function Poster({ p, w, h, bear, mark }: { p: PosterSpec; w: number; h: number; bear: string; mark: string }) {
  const tall = h - 1350; // story хэмжээнд нэмэгдэх өндөр
  const top = 70 + Math.round(tall * 0.2);
  const s1 = fit(p.line1, 150, 700);
  const s2 = fit(p.line2, 150, 700);
  const tagTop = top + s1 + s2 + 16;
  const listTop = Math.max(tagTop + (p.tag ? 130 : 30), 520 + Math.round(tall * 0.45));
  const night = p.theme === "night";
  const bg = night ? "linear-gradient(180deg, #070B24 0%, #0E2A78 55%, #1554D1 100%)" : "linear-gradient(180deg, #0A2F8F 0%, #1554D1 55%, #4C9BFF 100%)";
  const abs = { position: "absolute", display: "flex" } as const;
  return (
    <div style={{ width: w, height: h, display: "flex", position: "relative", overflow: "hidden", backgroundImage: bg, fontFamily: "Nunito", color: "#fff" }}>
      <div style={{ ...abs, left: 520, top: -260, width: 900, height: 900, borderRadius: 450, background: "rgba(255,255,255,.07)" }} />
      <div style={{ ...abs, left: 640, top: 240 + tall / 2, width: 760, height: 760, borderRadius: 380, background: "rgba(255,255,255,.08)" }} />
      {SNOW.map(([x, y, r], i) => (
        <div key={i} style={{ ...abs, left: x, top: y + (y > 300 ? tall / 2 : 0), width: r * 2, height: r * 2, borderRadius: r, background: night && i % 3 === 0 ? SUN : "rgba(255,255,255,.85)" }} />
      ))}

      <div style={{ ...abs, left: 64, top, flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: s1, fontWeight: 900, lineHeight: 1, letterSpacing: -3, textShadow: `0 8px 0 ${SHADOW}` }}>{p.line1}</div>
        <div style={{ display: "flex", fontSize: s2, fontWeight: 900, lineHeight: 1, letterSpacing: -3, color: SUN, textShadow: `0 8px 0 ${SHADOW}` }}>{p.line2}</div>
      </div>
      {p.tag ? (
        <div style={{ ...abs, left: 70, top: tagTop, padding: "8px 28px 12px", borderRadius: 24, background: CORAL, fontSize: fit(p.tag, 62, 520), fontWeight: 900, transform: "rotate(-3deg)", boxShadow: `0 8px 0 ${SHADOW}` }}>{p.tag}</div>
      ) : null}

      <div style={{ ...abs, right: 40, top, width: 250, height: 250, borderRadius: 125, background: "#fff", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(8deg)", boxShadow: `0 10px 0 ${SHADOW}` }}>
        <div style={{ display: "flex", fontSize: fit(p.badge_top, 78, 215), fontWeight: 900, color: BLUE, lineHeight: 1.05 }}>{p.badge_top}</div>
        <div style={{ display: "flex", fontSize: fit(p.badge_bottom, 32, 260), fontWeight: 900, color: CORAL }}>{p.badge_bottom}</div>
      </div>

      <div style={{ ...abs, left: -260, top: h - 240, width: 1100, height: 520, borderRadius: "50%", background: "#EAF3FF" }} />
      <div style={{ ...abs, left: 380, top: h - 290, width: 1100, height: 560, borderRadius: "50%", background: "#fff" }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={bear} width={640} height={640} style={{ position: "absolute", left: 480, top: h - 880 - Math.round(tall * 0.15) }} />

      <div style={{ ...abs, left: 60, top: listTop, flexDirection: "column", gap: 16 }}>
        {p.items.map((it, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", width: 450, padding: "14px 26px 18px", borderRadius: 26, background: "#fff", boxShadow: "0 8px 18px rgba(6,23,63,.22)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", fontSize: fit(it.name, 30, 500), fontWeight: 900, color: INK }}>{it.name}</div>
              {it.star ? (
                <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "2px 10px", borderRadius: 14, background: SUN, color: INK, fontSize: 20, fontWeight: 900 }}>
                  5
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path fill={INK} d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.3l7.1-.7z" />
                  </svg>
                </div>
              ) : null}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 2 }}>
              <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: "#5B6B8C" }}>{it.meta}</div>
              <div style={{ display: "flex", fontSize: 26, fontWeight: 900, color: BLUE }}>{it.price}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...abs, left: 60, bottom: 44, padding: "20px 44px 26px", borderRadius: 60, background: CORAL, fontSize: fit(p.cta, 44, 900), fontWeight: 900, boxShadow: "0 10px 0 rgba(6,23,63,.3)" }}>{p.cta}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={mark} width={216} height={95} style={{ position: "absolute", right: 44, bottom: 50 }} />
    </div>
  );
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const spec = readPoster(q.get("d"), q.get("s"));
  if (!spec) return Response.json({ error: "Постерын холбоос буруу эсвэл хүчингүй" }, { status: 400 });
  const size = (q.get("size") ?? "ig") as PosterSize;
  const [w, h] = POSTER_SIZES[size] ?? POSTER_SIZES.ig;
  const { fonts, bear, mark } = await loadAssets();
  return new ImageResponse(<Poster p={spec} w={w} h={h} bear={bear} mark={mark} />, {
    width: w,
    height: h,
    fonts,
    headers: { "Cache-Control": "private, max-age=86400", "Content-Disposition": `inline; filename="zuca-poster-${size}.png"` },
  });
}
