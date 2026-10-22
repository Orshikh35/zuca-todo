/**
 * ZuCa брэндбук · Хувилбар 2 · 2026.10
 * Эх сурвалж: camp_mobile аппын lib/core/ds/ (өнгө, фонт, хэлбэр, компонент, маскот),
 * zuca.mn вэб (хуучин zc токен). Гайдлайн хуудас (/guideline) энэ файлаас уншина.
 */

export const BRAND = {
  name: "ZuCa",
  opsName: "ZUCA Ops",
  site: "https://zuca.mn",
  version: "Брэндбук · Хувилбар 2 · 2026.10",
  tagline: "Хүүхдэд тань тохирох зусланг хамтдаа олъё",
  lead: "Энэ гарын авлага camp_mobile аппын кодонд (lib/core/ds/) тодорхойлсон өнгө, фонт, хэлбэр, компонент, маскотыг нэг дор нэгтгэв. Апп, вэб, сошиал, хэвлэмэл материалд ижил дүрмээр мөрдөнө.",
  facts: [
    { k: "Primary", v: "#2F5BEA" },
    { k: "Secondary", v: "#F08A2C" },
    { k: "Гарчиг", v: "Unbounded" },
    { k: "Бичвэр", v: "Manrope" },
  ],
  footer: "ZuCa брэндбук · camp_mobile кодоос 2026.10.02-нд гаргав · Фонт: Google Fonts (OFL) · Дүрс: Lucide (ISC)",
} as const;

/** Хажуугийн агуулга — дараалал нь хуудасны бүлгүүдтэй ижил */
export const CHAPTERS = [
  { id: "brand", n: "01", t: "Брэнд" },
  { id: "logo", n: "02", t: "Лого" },
  { id: "mascot", n: "03", t: "Маскот" },
  { id: "color", n: "04", t: "Өнгө" },
  { id: "type", n: "05", t: "Фонт" },
  { id: "shape", n: "06", t: "Хэлбэр ба зай" },
  { id: "glass", n: "07", t: "Шил ба гэрэл" },
  { id: "components", n: "08", t: "Компонент" },
  { id: "icons", n: "09", t: "Дүрс тэмдэг" },
  { id: "imagery", n: "10", t: "Зураг" },
  { id: "motion", n: "11", t: "Хөдөлгөөн" },
  { id: "voice", n: "12", t: "Бичвэр" },
  { id: "tokens", n: "13", t: "Код" },
  { id: "notes", n: "14", t: "Засах зүйлс" },
] as const;

export const IMG = {
  appIcon: "/brand/app-icon.webp",
  wordmark: "/brand/wordmark.webp",
  bearWave: "/brand/bear-wave.webp",
  bearTalk: "/brand/bear-talk.webp",
} as const;

/* ───────── 01 Брэнд ───────── */
export const AUDIENCE = [
  { k: "Үндсэн хэрэглэгч", b: "Эцэг эх.", t: "4–17 настай хүүхэдтэй, үнэ, байршил, аюулгүй байдлыг харьцуулж сонгодог." },
  { k: "Хоёрдогч", b: "Сургууль, багш.", t: "Намрын нэг өдрийн хөтөлбөрийг анги, сургуулиар захиалдаг." },
  { k: "Түнш", b: "Зуслангийн баг.", t: "Ээлж, суудал, бүртгэл, төлбөрөө ZuCa-аар удирддаг." },
] as const;

export const TRAITS = [
  { k: "Найрсаг", yes: "баавгай эхэлж мэндэлнэ, «та» гэж хүндэтгэнэ, дулаан өнгө хэрэглэнэ.", no: "албан бичгийн хэллэг, хэт урт тайлбар." },
  { k: "Найдвартай", yes: "үнэ, сул орон, үнэлгээг тоогоор нь шууд харуулна.", no: "«хамгийн шилдэг» гэх мэт нотолгоогүй магтаал, хуурамч яаруулга." },
  { k: "Хөгжилтэй", yes: "тод хатуу өнгө, баавгайн дүр, жижиг хөдөлгөөн.", no: "хүүхэлдэйн хэт олон элемент, нэг дэлгэцэнд 3-аас олон тод өнгө." },
  { k: "Ойлгомжтой", yes: "нэг дэлгэц — нэг гол үйлдэл, үйл үгээр эхэлсэн товч.", no: "ижил жинтэй хоёр том товч, далд цэс." },
] as const;

/* ───────── 02 Лого ───────── */
export const LOGO_COLORS = [
  { name: "Icon Blue", role: "Дүрсний суурь", hex: "#0E76F3" },
  { name: "Icon Sky", role: "Градиентийн дунд", hex: "#169BFD" },
  { name: "Icon Glow", role: "Градиентийн гэрэл", hex: "#76E2FC", dark: true },
  { name: "Wordmark", role: "Бичгийн градиент", hex: "#257FF8 → #48C2F2", bg: "linear-gradient(90deg,#257FF8,#48C2F2)" },
  { name: "Fur", role: "Баавгайн үс", hex: "#EE8436 · #DC7C32", bg: "#EE8436", dark: true },
  { name: "Muzzle", role: "Хошуу, гэдэс", hex: "#FDDEAA", dark: true },
] as const;

export const LOGO_MIN = [
  ["Үгэн тэмдэг", "≥ 96 px өргөн", "≥ 25 мм"],
  ["Аппын дүрс", "≥ 32 px", "≥ 10 мм"],
  ["Зөвхөн «ZuCa» бичиг", "≥ 64 px өргөн", "≥ 18 мм"],
] as const;

export const LOGO_DONT = [
  { t: "Сунгах, шахах", style: { transform: "scaleX(1.5)" } },
  { t: "Эргүүлэх", style: { transform: "rotate(-14deg)" } },
  { t: "Өнгийг солих", style: { filter: "hue-rotate(140deg)" } },
  { t: "Улбар шар, зурагтай дэвсгэр дээр шууд тавих", bg: "#F08A2C" },
  { t: "Сүүдэр, хүрээ нэмэх", style: { filter: "drop-shadow(4px 4px 0 #121620)" } },
  { t: "Өөр фонтоор дахин бичих", text: true },
] as const;

/* ───────── 03 Маскот ───────── */
export const MASCOT_TRAITS = [
  { c: "#EE8436", t: "Улбар хүрэн үс" },
  { c: "#FDDEAA", t: "Цөцгий хошуу, гэдэс" },
  { c: "#2E77F6", t: "«ZuCa» бичигтэй цэнхэр малгай" },
  { c: "#1260E0", t: "Цэнхэр ороолт, үүргэвч" },
  { c: "#2A1A12", t: "Том хар нүд, инээмсэглэл" },
  { c: "#FFFFFF", t: "Тод цагаан тусгал, зөөлөн гэрэл" },
] as const;

export const CATEGORIES = [
  { id: "adventure", t: "Адал явдал", sub: "Явган гутал, үүргэвч", hex: "#E2602B", key: "Ds.catAdventure", img: "/brand/bear-adventure.webp" },
  { id: "sport", t: "Спорт", sub: "Сагсны өмсгөл, бөмбөг", hex: "#1FA463", key: "Ds.catSport", img: "/brand/bear-sport.webp" },
  { id: "language", t: "Хэл", sub: "Нүдний шил, ном, харандаа", hex: "#2F5BEA", key: "Ds.catLanguage", img: "/brand/bear-language.webp" },
  { id: "art", t: "Урлаг", sub: "Микрофон, хүрэм", hex: "#C2408A", key: "Ds.catArt", img: "/brand/bear-art.webp" },
  { id: "science", t: "Шинжлэх ухаан", sub: "Цагаан халат, колба", hex: "#7B5CF0", key: "Ds.catScience", img: "/brand/bear-science.webp" },
  { id: "tradition", t: "Уламжлал", sub: "Дээл, бүс, гутал", hex: "#D4932A", key: "Ds.catFamily", img: "/brand/bear-tradition.webp", dark: true },
] as const;

export const MASCOT_PLACES = [
  ["Splash, Тавтай морил", "Даллаж буй бүтэн бие", "300–330 pt", "Танилцуулга, анхны сэтгэгдэл"],
  ["Хүүхдийн мэдээлэл асуух", "Бүтэн бие + яриан хөөс", "104 pt", "Асуултыг баавгай асууна"],
  ["Нүүр · «Баавгайн зөвлөгөө»", "Бүтэн бие, хавтангаас хагас гарсан", "118 pt", "Зөвлөгөө"],
  ["Чиглэлийн хавтан", "Чиглэлийн баавгай", "52 pt", "Ангиллыг таниулах"],
  ["Хоосон төлөв, алдаа", "Даллаж буй бүтэн бие", "150 pt", "Сэтгэл тайвшруулах"],
  ["Бүртгэл баталгаажлаа", "Бүтэн бие, сүүдэртэй", "170 pt", "Баяр хуваалцах"],
] as const;

export const MASCOT_DO = ["Дэлгэц бүрт нэгээс илүүгүй баавгай.", "Баавгай хэрэглэгч рүү эсвэл гол үйлдэл рүү харсан байрлал.", "Шинэ хувцас нэмэхэд цэнхэр малгай, «ZuCa» бичгийг хадгална."] as const;
export const MASCOT_DONT = ["Үсний өнгийг өөрчлөх, хар цагаан болгох.", "Чих, малгайг тайрч хавтгай дүрслэх.", "Айсан, уурласан, гунигтай царай.", "Брэндийн бус дүрүүдтэй хамт тавих."] as const;

/* ───────── 04 Өнгө ───────── */
export const PRIMARY = [
  { role: "Primary · Үндсэн", name: "ZuCa Blue", hex: "#2F5BEA", fg: "#fff", use: "Гол товч, сонгогдсон төлөв, холбоос, явцын шугам, харьцуулалт, тавтай морилын дугуй.", meta: ["RGB 47 91 234 · HSL 226° 81% 55%", "Ds.blue · ColorScheme.primary"] },
  { role: "Secondary · Туслах", name: "Bear Orange", hex: "#F08A2C", fg: "#121620", use: "Баавгайн үснээс авсан. Аватар, мэндчилгээ, тэмдэглэгээ, «Удахгүй» төлөв, хадгалсан хавтан.", meta: ["RGB 240 138 44", "Ds.orange"] },
  { role: "Accent · Тодруулга", name: "Sun Amber", hex: "#F6B545", fg: "#121620", use: "Од, үнэлгээ, чимэглэлийн дугуй, цайвар горимын гэрэл.", meta: ["RGB 246 181 69", "Ds.amber"] },
] as const;

export const RAMP_BLUE = [["50", "#EAEFFD"], ["100", "#CBD6FA"], ["300", "#97ADF4"], ["400", "#6384EF"], ["500", "#2F5BEA"], ["600", "#284DC7"], ["700", "#2140A4"], ["900", "#1A3281"]] as const;
export const RAMP_ORANGE = [["50", "#FEF3EA"], ["100", "#FBE2CA"], ["300", "#F8C496"], ["400", "#F4A761"], ["500", "#F08A2C"], ["600", "#CC7525"], ["700", "#B65E0D"], ["900", "#844C18"]] as const;

export const MODE_DARK = {
  title: "Бараан · Ds.darkTokens",
  bg: "#0C0D11",
  fg: "#F2F3F6",
  line: "#23262F",
  rows: [
    ["#0C0D11", "Night · дэвсгэр", "#0C0D11"],
    ["#161922", "Surface · карт, оролт", "#161922"],
    ["#23262F", "Surface 2 · товч, ул", "#23262F"],
    ["#F2F3F6", "Текст", "#F2F3F6"],
    ["rgba(242,243,246,.62)", "Туслах текст", "#F2F3F6 · 62%"],
    ["rgba(255,255,255,.08)", "Шугам", "#FFFFFF · 8%"],
  ],
} as const;
export const MODE_LIGHT = {
  title: "Цайвар · Ds.lightTokens",
  bg: "#F3F5F9",
  fg: "#121620",
  line: "#E9EDF4",
  rows: [
    ["#F3F5F9", "Mist · дэвсгэр", "#F3F5F9"],
    ["#FFFFFF", "Surface · карт, оролт", "#FFFFFF"],
    ["#E9EDF4", "Surface 2 · товч, ул", "#E9EDF4"],
    ["#121620", "Ink · текст", "#121620"],
    ["rgba(18,22,32,.6)", "Туслах текст", "#121620 · 60%"],
    ["rgba(18,22,32,.07)", "Шугам", "#121620 · 7%"],
  ],
} as const;

export const STATUS_COLORS = [
  { t: "● Бүртгэл нээлттэй", key: "Ds.green", hex: "#34C46E", dark: true },
  { t: "● Удахгүй нээгдэнэ", key: "Ds.orange", hex: "#F08A2C", dark: true },
  { t: "● Ээлж дүүрсэн", key: "Ds.grey", hex: "#9AA0AB", dark: true },
  { t: "Алдаа, гарах", key: "Ds.red", hex: "#E5484D" },
  { t: "♥ Хадгалсан", key: "Ds.heart", hex: "#FF5A6E", dark: true },
] as const;

/** [текст/дэвсгэр, харьцаа, жижиг, том, дүгнэлт] — ok=AA/AAA, bad=Унана */
export const CONTRAST = [
  ["Цагаан / ZuCa Blue", "5.52", "AA", "AA", "Товчны текстэд тохиромжтой"],
  ["Ink #121620 / Bear Orange", "7.21", "AAA", "AAA", "Улбар шар дээр бараан текст"],
  ["Цагаан / Bear Orange", "2.51", "Унана", "Унана", "Цагаан текст бүү хэрэглэ, эсвэл #B65E0D"],
  ["Ink / Sun Amber", "10.00", "AAA", "AAA", "Шар дээр зөвхөн бараан текст"],
  ["Цагаан / Нээлттэй ногоон", "2.27", "Унана", "Унана", "Шошгонд #23864B хэрэглэ"],
  ["Цагаан / Спорт #1FA463", "3.21", "Унана", "AA", "Зөвхөн том, тод гарчиг"],
  ["Цагаан / Адал явдал #E2602B", "3.53", "Унана", "AA", "Зөвхөн том, тод гарчиг"],
  ["Цагаан / Урлаг #C2408A", "4.78", "AA", "AA", "Тохиромжтой"],
  ["Цагаан / Шинжлэх ухаан #7B5CF0", "4.53", "AA", "AA", "Тохиромжтой"],
  ["Цагаан / Уламжлал #D4932A", "2.62", "Унана", "Унана", "Бараан текст эсвэл #9D6D1F"],
  ["ZuCa Blue / Night #0C0D11", "3.52", "Унана", "AA", "Бараан дээр цэнхэр жижиг текст бүү хэрэглэ"],
  ["Текст #F2F3F6 / Night", "17.50", "AAA", "AAA", "Үндсэн текст"],
  ["Ink / Mist #F3F5F9", "16.57", "AAA", "AAA", "Үндсэн текст"],
] as const;

/* ───────── 05 Фонт ───────── */
export const FONTS = [
  { role: "Гарчиг · Display", name: "Unbounded", spec: "600 үндсэн · 700 «ZuCa» бичиг · −0.025em", alpha: "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ 0123456789 ₮", font: "display" },
  { role: "Бичвэр · UI", name: "Manrope", spec: "500 бичвэр · 600 мета · 700 шошго · 800 товч", alpha: "АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ 0123456789 ₮", font: "ui" },
  { role: "Шошго · Mono", name: "JetBrains Mono", spec: "500 · ТОМ ҮСЭГ · +0.08em", alpha: "АЛХАМ 1/2 · 2026.09.25 · БААВГАЙН ЗӨВЛӨГӨӨ", font: "mono" },
] as const;

export type Scale = { name: string; spec: string; where?: string; sample: string; font: "display" | "ui" | "mono"; size: number; weight: number; lh?: number; ls?: string; muted?: boolean; status?: string };
export const TYPE_SCALE: Scale[] = [
  { name: "Display XL", spec: "Unbounded 700 · 46/1.0", where: "Splash-ийн «ZuCa»", sample: "ZuCa", font: "display", size: 46, weight: 700, lh: 1, ls: "-0.03em" },
  { name: "Display L", spec: "Unbounded 600 · 30/1.18", where: "Табын гарчиг", sample: "Зуслан хайх", font: "display", size: 30, weight: 600, lh: 1.18, ls: "-0.025em" },
  { name: "Display M", spec: "Unbounded 600 · 28/1.16", where: "Нүүрний гарчиг, зуслангийн нэр", sample: "Энэ улиралд хаашаа явах вэ?", font: "display", size: 28, weight: 600, lh: 1.16, ls: "-0.025em" },
  { name: "Display S", spec: "Unbounded 600 · 25–26/1.2", where: "Асуулт, onboarding", sample: "Хүүхдийнхээ тухай хэлээч", font: "display", size: 25, weight: 600, lh: 1.2, ls: "-0.025em" },
  { name: "Heading", spec: "Unbounded 600 · 19", where: "Хэсгийн гарчиг", sample: "Танд санал болгох", font: "display", size: 19, weight: 600, lh: 1.25, ls: "-0.02em" },
  { name: "Title / Price", spec: "Unbounded 600 · 15–17", where: "Үнэ, зураг дээрх нэр", sample: "1,150,000₮ / ээлж", font: "display", size: 17, weight: 600 },
  { name: "Button", spec: "Manrope 800 · 16", where: "58 pt гол товч", sample: "Бүртгүүлэх", font: "ui", size: 16, weight: 800 },
  { name: "Card title", spec: "Manrope 800 · 15/1.25", sample: "Баянгол зуслан", font: "ui", size: 15, weight: 800, lh: 1.25 },
  { name: "Body", spec: "Manrope 500 · 14/1.55", sample: "Монголын зуслангуудын байршил, нас, үнэ, хөтөлбөрийг нэг дороос харьцуулаад хэдхэн алхмаар бүртгүүлээрэй.", font: "ui", size: 14, weight: 500, lh: 1.55 },
  { name: "Meta", spec: "Manrope 600 · 12–13", sample: "Улаанбаатар · 7–14 нас", font: "ui", size: 12.5, weight: 600, muted: true },
  { name: "Status / Pill", spec: "Manrope 800 · 11–12", sample: "Бүртгэл нээлттэй", font: "ui", size: 12, weight: 800, status: "#23864B" },
  { name: "Eyebrow", spec: "JetBrains Mono 500 · 10.5", where: "ТОМ ҮСЭГ, +0.08em", sample: "БААВГАЙН ЗӨВЛӨГӨӨ", font: "mono", size: 10.5, weight: 500, ls: "0.08em", muted: true },
];

export const FONT_NOTE = "Аппын нэвтрэх, OTP дэлгэц болон brand_button.dart, code_input.dart хуучин Outfit фонт (zc.dart) хэрэглэсээр байна. Энэ нь брэндийн фонт биш, шинэ материалд бүү хэрэглэ.";

/* ───────── 06 Хэлбэр ───────── */
export const RADII = [
  { r: 999, t: "Pill · h/2", d: "Товч, chip, навигаци" },
  { r: 30, t: "30", d: "Том карт, баатар хавтан, хуудас" },
  { r: 26, t: "26", d: "Жагсаалтын карт, bento хавтан" },
  { r: 22, t: "22–24", d: "Шилэн самбар, сонголт" },
  { r: 20, t: "20", d: "Зургийн хавтан, жижиг хавтан" },
  { r: 14, t: "14–16", d: "Оролт, нас сонгох нүд" },
] as const;

export const SIZES = [
  ["Гол товч", "58 pt", "29", "Manrope 800 · 16, цэнхэр гэрэлтэлт"],
  ["Хоёрдогч товч", "50 pt", "25", "Surface өнгө"],
  ["Дугуй шилэн товч", "44 pt", "22", "Буцах, хаах, хонх"],
  ["Chip", "38 pt", "19", "Шүүлтүүр"],
  ["Segmented", "46 pt", "23", "3 сонголт, гулсдаг дэвсгэр"],
  ["Навигацийн самбар", "66 pt", "33", "Идэвхтэй дугуй 50 pt"],
  ["Хайлтын талбар", "56–58 pt", "28–29", "Шилэн"],
] as const;

export const SPACING = [4, 8, 10, 12, 14, 16, 20, 26, 30] as const;

/* ───────── 07 Шил ───────── */
export const GLASS_TABLE = [
  ["Шилэн товч, самбар (--gl)", "135° rgba(255,255,255,.16) → .04", "135° rgba(255,255,255,.82) → .45"],
  ["Хүрээ (--glb)", "rgba(255,255,255,.18)", "rgba(255,255,255,.90)"],
  ["Сүүдэр (--gls)", "0 14 34 rgba(0,0,0,.45)", "0 14 34 rgba(30,50,100,.16)"],
  ["Том самбар (--gp)", "160° .11 → .03", "160° .80 → .45"],
  ["Бүдгэрүүлэлт", "blur 24px · saturate 1.8 (Flutter: ImageFilter.blur(sigma 12))", ""],
  ["Өнгөн дээрх шил", "135° rgba(255,255,255,.32) → .08 · хүрээ .38 — зураг, ангиллын хавтан дээр", ""],
  ["Гэрэл 1", "#2F5BEA · 55% · ⌀460", "#2F5BEA · 45% · ⌀460"],
  ["Гэрэл 2", "#F08A2C · 35% · ⌀380", "#F6B545 · 40% · ⌀380"],
] as const;
export const GLASS_DO = ["Доод навигаци, дээд товчнууд", "Доод «Бүртгүүлэх» самбар", "Зураг дээрх мэдээллийн хавтан", "Харилцах цонх, хуудас"] as const;
export const GLASS_DONT = ["Зуслангийн карт, ангиллын хавтан", "Гол товч (цэнхэр)", "Жагсаалтын мөр, оролтын талбар", "Шил дотор шил давхарлахгүй"] as const;

/* ───────── 09 Дүрс ───────── */
export const ICON_SIZES = [
  ["Навигаци, гарчгийн дүрс", "21 pt"],
  ["Шилэн дугуй товч дотор", "18–19 pt"],
  ["Мэдээллийн мөр, шошго", "13–16 pt"],
  ["Сонголтын дүрс (44 pt хавтан дотор)", "21 pt"],
] as const;

/* ───────── 10 Зураг ───────── */
export const IMAGE_DO = ["Хүүхдүүд идэвхтэй оролцож буй, байгалийн гэрэлтэй", "Зуслангийн байр, байгаль, хоол — үнэн бодит", "Хэвтээ 4:3 буюу түүнээс өргөн, 1200 px-ээс дээш"] as const;
export const IMAGE_DONT = ["Стокийн гадаад хүүхдүүдийн зураг", "Текст, лого шингээсэн постер зураг", "Хүүхдийн нүүрийг эцэг эхийн зөвшөөрөлгүй ойроос"] as const;

/* ───────── 11 Хөдөлгөөн ───────── */
export const MOTION_DEMOS = [
  { t: "Сонголт шилжих", ease: "cubic-bezier(.175,.885,.32,1.275)", ms: 320, s: "320 мс · easeOutBack · segmented" },
  { t: "Гэрэл шилжих", ease: "cubic-bezier(.4,0,.2,1)", ms: 1400, s: "1.4–1.6 с · cubic(.4,0,.2,1)" },
  { t: "Дэлгэц солигдох", ease: "cubic-bezier(.215,.61,.355,1)", ms: 280, s: "280–320 мс · easeOutCubic" },
] as const;
export const MOTION_TABLE = [
  ["Дарах", "120 мс", "easeOut, scale 0.97 (товч 0.98, дугуй 0.92)", "DsTap"],
  ["Навигацийн дугуй", "380 мс", "easeOutBack", "GlassNavBar"],
  ["Segmented гулсагч", "320 мс", "easeOutBack", "DsSegmented"],
  ["Дэлгэц, алхам солигдох", "280–320 мс", "fade + 4–6% гулсалт", "Onboarding, асуулт"],
  ["Гэрлийн байрлал", "1.4 / 1.6 с", "cubic(.4,0,.2,1)", "DsBackground"],
  ["Splash", "2.1 с", "дугуй → баавгай (elasticOut) → цэгүүд → «ZuCa» → уриа", "SplashScreen"],
  ["Нас, сонирхол сонгох", "250–300 мс", "cubic(.3,1.5,.5,1) — бага зэрэг үсрэлттэй", "Onboarding"],
] as const;

/* ───────── 12 Бичвэр ───────── */
export const BUBBLES = ["Сайн уу! Би ZuCa баавгай", "Насанд нь тохирох ээлжийг санал болгоно!", "2 долоо хоногийн өмнө бүртгүүлбэл орон тоо баталгаатай!"] as const;
export const VOICE_TABLE = [
  ["Товч", "Бүртгүүлэх · Харьцуулах · Зуслан хайх", "Энд дарж бүртгэлээ эхлүүлнэ үү"],
  ["Хоосон төлөв", "Одоогоор хоосон байна. Таалагдсан зуслангаа ♡ дарж хадгалаарай.", "Өгөгдөл олдсонгүй"],
  ["Алдаа", "Мэдээллийг ачаалж чадсангүй. → Дахин оролдох", "Error 500. Уучлаарай, ямар нэг зүйл буруу боллоо!!!"],
  ["Яаралтай байдал", "12 сул орон үлдсэн", "СҮҮЛИЙН БОЛОМЖ! Яараарай!"],
  ["Баталгаа", "Бүртгэл баталгаажлаа!", "Таны хүсэлт амжилттай хүлээн авагдсан болно"],
] as const;
export const NUMBER_RULES = [
  ["Мөнгө", "1,150,000₮ · 1,150,000₮ / ээлж", "Мянгатыг таслалаар, ₮ араас зайгүй"],
  ["Огноо", "2026.09.25", "ОООО.СС.ӨӨ"],
  ["Ээлжийн хугацаа", "10.12 – 10.25 · 14 хоног", "Зураас хоёр талдаа зайтай"],
  ["Нас", "7–14 нас · 9 настай", "Богино зураас (–), хоосон зайгүй"],
  ["Үнэлгээ", "★ 4.8 (126)", "Нэг аравтын орон, хаалтанд тоо"],
  ["Сул орон", "12 сул", "Тоо + «сул»"],
  ["Тохирол", "84% тохирно", "Бүхэл хувь"],
  ["Алхам", "АЛХАМ 1/2", "Mono, том үсэг"],
] as const;

/* ───────── 13 Код ───────── */
export const TOKEN_FILES = [
  ["lib/core/ds/ds.dart", "Брэндийн өнгө, бараан/цайвар токен, DsText фонт, DsTheme"],
  ["lib/core/ds/glass.dart", "Glass, DsButton, DsChip, DsSegmented, DsStatus, DsTag, toast"],
  ["lib/core/ds/ambient.dart", "Дэлгэц бүрийн гэрлийн байрлал (GlowSpot)"],
  ["lib/core/ds/camp_style.dart", "Зургаан чиглэл, төлөв, судалтай дэвсгэр, лого хавтан, CampPhoto, маскот"],
  ["lib/core/ds/theme_mode.dart", "Бараан/цайвар горимын сонголт"],
  ["lib/core/widgets/glass_nav_bar.dart", "Доод навигаци"],
  ["lib/core/theme/zc.dart", "Хуучин (zuca.mn вэб) токен — шилжүүлэх шаардлагатай"],
] as const;

export const CSS_TOKENS = `/* ZuCa брэнд токен · camp_mobile/lib/core/ds/ds.dart */
:root {
  /* Брэнд */
  --zc-blue:        #2F5BEA;  /* Primary · Ds.blue */
  --zc-orange:      #F08A2C;  /* Secondary · Ds.orange */
  --zc-amber:       #F6B545;  /* Accent · Ds.amber */

  /* Төлөв */
  --zc-open:        #34C46E;
  --zc-soon:        #F08A2C;
  --zc-full:        #9AA0AB;
  --zc-error:       #E5484D;
  --zc-heart:       #FF5A6E;

  /* Чиглэл */
  --zc-cat-adventure: #E2602B;
  --zc-cat-sport:     #1FA463;
  --zc-cat-language:  #2F5BEA;
  --zc-cat-art:       #C2408A;
  --zc-cat-science:   #7B5CF0;
  --zc-cat-tradition: #D4932A;

  /* Цайвар горим */
  --zc-bg:        #F3F5F9;
  --zc-surface:   #FFFFFF;
  --zc-surface-2: #E9EDF4;
  --zc-ink:       #121620;
  --zc-muted:     rgba(18, 22, 32, .60);
  --zc-line:      rgba(18, 22, 32, .07);

  /* Фонт */
  --zc-font-display: "Unbounded", "Manrope", sans-serif;
  --zc-font-ui:      "Manrope", system-ui, sans-serif;
  --zc-font-mono:    "JetBrains Mono", monospace;

  /* Хэлбэр */
  --zc-radius-card:  26px;
  --zc-radius-panel: 30px;
  --zc-gutter:       20px;
}

[data-theme="dark"] {
  --zc-bg:        #0C0D11;
  --zc-surface:   #161922;
  --zc-surface-2: #23262F;
  --zc-ink:       #F2F3F6;
  --zc-muted:     rgba(242, 243, 246, .62);
  --zc-line:      rgba(255, 255, 255, .08);
}`;

/* ───────── 14 Засах зүйлс ───────── */
export const ISSUES = [
  { lvl: "Өндөр", t: "Гурван өөр цэнхэр", d: "Апп #2F5BEA, хуучин вэб токен (zc.dart) #0051FF, лого #0E76F3 → #169BFD. Санал: UI-д #2F5BEA-г цорын ганц primary болгож zuca.mn-д мөн хэрэгжүүлэх, логоны градиентийг зөвхөн лого, аппын дүрсэнд үлдээх." },
  { lvl: "Өндөр", t: "Улбар шар, ногоон дээр цагаан текст", d: "Аватарын үсэг, «Хадгалсан» хавтан, «Баталгаажсан» шошго цагаан текстээр бичигдсэн, тодосгогч нь 2.3–2.5 буюу шаардлага хангахгүй. Санал: бараан #121620 текст эсвэл 700 өнгө (#B65E0D, #23864B)." },
  { lvl: "Дунд", t: "Хуучин Outfit фонт", d: "Нэвтрэх, OTP дэлгэц, brand_button.dart, code_input.dart Outfit-ээр бичигдсэн. Санал: Unbounded / Manrope руу шилжүүлж, Outfit.ttf-ийг pubspec-ээс хасах." },
  { lvl: "Дунд", t: "Unbounded-д Ө, Ү байхгүй", d: "Гарчигт Ө/Ү үсэг Manrope-оор солигдож харагдана. Санал: Ө, Ү-г Unbounded-ийн хэлбэрээр нэмж зуруулах, эсвэл монгол кирилл бүрэн өөр гарчгийн фонт сонгох." },
  { lvl: "Дунд", t: "Вектор лого байхгүй", d: "Лого зөвхөн PNG: дүрс 554 px, үгэн тэмдэг 216 × 95 px. Хэвлэл, баннерт хангалтгүй. Санал: SVG/PDF хувилбар, цагаан (нэг өнгөт) хувилбар, баавгайгүй «ZuCa» бичгийг тусад нь бэлтгэх." },
  { lvl: "Бага", t: "Нэр ба түлхүүр зөрсөн", d: "«Уламжлал» чиглэл кодонд family / catFamily нэртэй хэвээр. Санал: tradition / catTradition болгох." },
] as const;
export const ISSUES_NOTE = "Хамгаалалтын зай, хамгийн бага хэмжээ, цэнхэр/улбар шарын 50–900 шат, зургийн сонголтын дүрэм кодонд байхгүй — эдгээрийг энэ брэндбук шинээр санал болгож байна. Бусад бүх утга аппын кодоос шууд авав.";
