"use client";

import { Download, Lock } from "lucide-react";
import { JetBrains_Mono, Manrope, Unbounded } from "next/font/google";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Card as GlassCard, Empty } from "@/components/ui";
import { BLUE, Cap, Card, Chapter, ChipSwatch, CopyBtn, DoDont, Eyebrow, Grid, H3, I, ICON_PATHS, INK, Muted, Note, Ok, ORANGE, Ramp, Table, glassDark, glassOnColor } from "@/components/guideline/blocks";
import {
  AUDIENCE, BRAND, BUBBLES, CATEGORIES, CHAPTERS, CONTRAST, CSS_TOKENS, FONTS, FONT_NOTE, GLASS_DO, GLASS_DONT, GLASS_TABLE, ICON_SIZES, IMAGE_DO, IMAGE_DONT, IMG, ISSUES, ISSUES_NOTE,
  LOGO_COLORS, LOGO_DONT, LOGO_MIN, MASCOT_DO, MASCOT_DONT, MASCOT_PLACES, MASCOT_TRAITS, MODE_DARK, MODE_LIGHT, MOTION_DEMOS, MOTION_TABLE, NUMBER_RULES, PRIMARY, RADII, RAMP_BLUE, RAMP_ORANGE,
  SIZES, SPACING, STATUS_COLORS, TOKEN_FILES, TRAITS, TYPE_SCALE, VOICE_TABLE,
} from "@/lib/brand";
import { useStore } from "@/lib/data/store";
import { isAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

// Брэндийн гурван фонт — зөвхөн энэ хуудсанд ачаална (next/font self-host)
const unbounded = Unbounded({ subsets: ["latin", "cyrillic"], weight: ["500", "600", "700"], variable: "--font-unbounded", display: "swap" });
const manrope = Manrope({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin", "cyrillic"], weight: ["500"], variable: "--font-jbmono", display: "swap" });

const FONT_VARS = {
  "--f-display": "var(--font-unbounded), var(--font-manrope), system-ui, sans-serif",
  "--f-ui": "var(--font-manrope), system-ui, sans-serif",
  "--f-mono": "var(--font-jbmono), ui-monospace, monospace",
  "--zb": BLUE,
  "--zo": ORANGE,
} as CSSProperties;

const FAMILY = { display: "var(--f-display)", ui: "var(--f-ui)", mono: "var(--f-mono)" } as const;

export default function GuidelinePage() {
  const { me } = useStore();
  const [active, setActive] = useState<string>(CHAPTERS[0].id);
  const rail = useRef<HTMLElement>(null);

  // Харагдаж буй бүлгийг TOC дээр тодруулна
  useEffect(() => {
    if (!isAdmin(me) || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-35% 0px -60% 0px" },
    );
    document.querySelectorAll("section[data-chapter]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [me]);
  useEffect(() => {
    const a = rail.current?.querySelector<HTMLElement>(`a[href="#${active}"]`);
    if (a && rail.current && window.innerWidth < 1024) rail.current.scrollTo({ left: a.offsetLeft - rail.current.clientWidth / 2 + a.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  if (!isAdmin(me)) {
    return (
      <GlassCard className="mt-6">
        <Empty icon={<Lock size={30} />} title="Энэ хэсэг зөвхөн админд нээлттэй" hint="Брэндбук" />
      </GlassCard>
    );
  }

  return (
    <div className={cn(unbounded.variable, manrope.variable, mono.variable, "relative font-(family-name:--f-ui) text-[15px] leading-relaxed font-medium text-ink")} style={FONT_VARS}>
      {/* Арын хоёр гэрэл — брэндийн цэнхэр, улбар шар */}
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(520px_520px_at_88%_-6%,rgb(47_91_234/0.22),transparent_66%),radial-gradient(440px_440px_at_-8%_62%,rgb(246_181_69/0.26),transparent_66%)] dark:bg-[radial-gradient(520px_520px_at_88%_-6%,rgb(47_91_234/0.4),transparent_66%),radial-gradient(440px_440px_at_-8%_62%,rgb(240_138_44/0.22),transparent_66%)]" />

      <div className="grid gap-7 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        {/* ───── TOC ───── */}
        <nav
          ref={rail}
          aria-label="Агуулга"
          className="scroll-thin sticky top-[76px] z-20 -mx-3 flex gap-1.5 overflow-x-auto px-3 py-2 backdrop-blur-xl lg:top-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:self-start lg:overflow-visible lg:px-0 lg:py-0 lg:backdrop-blur-none"
        >
          <div className="mb-4 hidden items-center gap-2.5 lg:flex">
            <Image src={IMG.appIcon} alt="" width={38} height={38} className="rounded-[11px]" />
            <b className="font-(family-name:--f-display) text-lg font-bold tracking-[-0.02em]">ZuCa</b>
          </div>
          {CHAPTERS.map((c) => {
            const on = active === c.id;
            return (
              <a
                key={c.id}
                href={`#${c.id}`}
                className={cn(
                  "flex shrink-0 items-baseline gap-2.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap transition lg:text-[14px]",
                  on ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "border border-line bg-surface-solid hover:bg-zinc-100 lg:border-0 lg:bg-transparent",
                )}
              >
                <span className={cn("hidden w-[18px] font-(family-name:--f-mono) text-[10.5px] font-medium lg:inline", on ? "opacity-70" : "text-zinc-500")}>{c.n}</span>
                {c.t}
              </a>
            );
          })}
        </nav>

        <main className="flex min-w-0 flex-col gap-20 lg:gap-24">
          {/* ───── Нүүр ───── */}
          <header className="grid items-center gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
            <div>
              <Eyebrow tone="blue">{BRAND.version}</Eyebrow>
              <h1 className="mt-3.5 font-(family-name:--f-display) text-[64px] leading-[0.95] font-bold tracking-[-0.04em] sm:text-[96px]">{BRAND.name}</h1>
              <p className="mt-3.5 max-w-[18ch] font-(family-name:--f-display) text-[22px] leading-tight font-semibold tracking-[-0.02em] sm:text-[26px]">{BRAND.tagline}</p>
              <p className="mt-4 max-w-[62ch] text-[16px] text-zinc-500 sm:text-[17px]">{BRAND.lead}</p>
              <div className="mt-7 grid grid-cols-2 gap-2.5 2xl:grid-cols-4">
                {BRAND.facts.map((f) => (
                  <div key={f.k} className="glass min-w-0 rounded-[20px] px-3.5 py-3">
                    <Eyebrow>{f.k}</Eyebrow>
                    <b className="mt-1 block font-(family-name:--f-display) text-[14px] font-semibold tracking-[-0.02em] break-all">{f.v}</b>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative order-first aspect-square w-full max-w-[300px] justify-self-center md:order-none md:max-w-[420px]" aria-hidden>
              <div className="absolute inset-[6%] rounded-full" style={{ background: BLUE }} />
              <div className="absolute inset-[16%] rounded-full border-2 border-white/20" />
              <div className="absolute top-[2%] right-[8%] aspect-square w-[13%] rounded-full bg-[#F6B545]" />
              <div className="absolute bottom-[12%] left-[6%] aspect-square w-[6%] rounded-full" style={{ background: ORANGE }} />
              <Image src={IMG.bearWave} alt="" width={520} height={520} priority className="absolute inset-x-0 -top-[4%] h-auto w-full drop-shadow-[0_22px_26px_rgb(0_0_0/0.22)]" />
            </div>
          </header>

          {/* ───── 01 Брэнд ───── */}
          <Chapter id="brand" n="01" label="Брэндийн цөм" title="Эцэг эхэд зусланг хурдан, итгэлтэй сонгуулна" lead="ZuCa бол Монголын хүүхдийн зуслангуудыг нэг дороос хайж, харьцуулж, онлайнаар бүртгүүлдэг платформ. Аппын бүх шийдвэр нэг асуултад захирагдана: эцэг эх хүүхдэдээ тохирох зусланг хурдан олж, бүрэн мэдээлэл аваад, хэдхэн алхмаар бүртгүүлж чадаж байна уу?">
            <Grid cols={3}>
              {AUDIENCE.map((a) => (
                <Card key={a.k}>
                  <Eyebrow>{a.k}</Eyebrow>
                  <p className="mt-2">
                    <b>{a.b}</b> {a.t}
                  </p>
                </Card>
              ))}
            </Grid>
            <H3>Брэндийн зан чанар</H3>
            <Grid>
              {TRAITS.map((t) => (
                <Card key={t.k} className="flex flex-col gap-2">
                  <div className="font-(family-name:--f-display) text-[20px] font-semibold tracking-[-0.02em]">{t.k}</div>
                  <p className="text-[13.5px] leading-normal">
                    <Ok>Тийм:</Ok> {t.yes}
                  </p>
                  <p className="text-[13.5px] leading-normal">
                    <b className="font-extrabold text-[#E5484D]">Үгүй:</b> {t.no}
                  </p>
                </Card>
              ))}
            </Grid>
            <H3>Нэрийг хэрхэн бичих вэ</H3>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
              <Card className="rounded-[22px] px-4.5 py-4">
                <Eyebrow tone="ok">Зөв</Eyebrow>
                <p className="mt-2 font-(family-name:--f-display) text-[28px] font-bold tracking-[-0.02em]">ZuCa</p>
                <Cap>Латинаар, Z ба C том үсгээр. Лого, малгай, апп дотор ингэж бичигддэг.</Cap>
              </Card>
              <Card className="rounded-[22px] px-4.5 py-4">
                <Eyebrow tone="bad">Буруу</Eyebrow>
                <p className="mt-2 font-(family-name:--f-display) text-[22px] font-bold tracking-[-0.02em] text-zinc-500">Zuca · ZUCA · zuca · Зука</p>
                <Cap>Хууль ёсны баримт бичигт компанийн бүртгэлтэй нэрийг хэрэглэж болно, харин хэрэглэгчид харагдах бүх газарт «ZuCa».</Cap>
              </Card>
            </div>
          </Chapter>

          {/* ───── 02 Лого ───── */}
          <Chapter
            id="logo"
            n="02"
            label="Лого"
            title="Үгэн тэмдэг ба аппын дүрс"
            lead={
              <>
                Брэнд хоёр үндсэн хэлбэртэй. Хэвтээ <b>үгэн тэмдэг</b> (ZuCa бичиг + баавгайн толгой) нь вэб, баримт бичиг, сурталчилгаанд. <b>Аппын дүрс</b> (цэнхэр дөрвөлжин дээрх баавгай) нь App Store, профайл зураг, жижиг хэмжээнд.
              </>
            }
          >
            <Grid>
              <div>
                <Stage bg="#fff">
                  <Image src={IMG.wordmark} alt="ZuCa үгэн тэмдэг" width={216} height={95} className="h-auto w-[min(320px,90%)]" />
                </Stage>
                <Cap className="flex items-center justify-between gap-2">
                  <span>Үгэн тэмдэг · assets/images/zuca_wordmark.png · цагаан, цайвар дэвсгэр дээр.</span>
                  <Dl href={IMG.wordmark} />
                </Cap>
              </div>
              <div>
                <Stage bg="#F3F5F9">
                  <Image src={IMG.appIcon} alt="ZuCa аппын дүрс" width={150} height={150} className="rounded-[34px] shadow-[0_18px_40px_rgb(14_118_243/0.35)]" />
                </Stage>
                <Cap className="flex items-center justify-between gap-2">
                  <span>Аппын дүрс · assets/images/zuca_logo.png · булангийн радиус ≈ 22%.</span>
                  <Dl href={IMG.appIcon} />
                </Cap>
              </div>
            </Grid>
            <H3>Логоны өнгө</H3>
            <Muted>
              Логоны цэнхэр нь аппын цэнхрээс арай тод, налуу градиент. Зөвхөн лого болон аппын дүрсэнд хэрэглэнэ; UI-д <b>#2F5BEA</b>.
            </Muted>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {LOGO_COLORS.map((c) => (
                <ChipSwatch key={c.name} label={c.name} name={c.role} hex={c.hex} bg={"bg" in c ? c.bg : undefined} dark={"dark" in c && c.dark} />
              ))}
            </div>
            <H3>Хамгаалалтын зай ба хамгийн бага хэмжээ</H3>
            <Muted>Кодонд тусгагдаагүй тул энэ брэндбукээр шинээр тогтоож байна.</Muted>
            <Grid className="items-center">
              <Card className="grid place-items-center rounded-3xl">
                <div className="relative inline-block rounded-lg border-[1.5px] border-dashed p-7" style={{ borderColor: BLUE }}>
                  <Image src={IMG.wordmark} alt="" width={216} height={95} className="block h-auto w-[216px] outline-1 outline-[#2F5BEA]/35" />
                  {(["top-1.5 left-1/2 -translate-x-1/2", "bottom-1.5 left-1/2 -translate-x-1/2", "left-2 top-1/2 -translate-y-1/2", "right-2 top-1/2 -translate-y-1/2"] as const).map((p) => (
                    <i key={p} className={cn("absolute font-(family-name:--f-mono) text-[10.5px] not-italic", p)} style={{ color: BLUE }}>
                      x
                    </i>
                  ))}
                </div>
              </Card>
              <div className="flex flex-col gap-2.5">
                <p>
                  <b>x = «Z» үсгийн өндөр.</b> Логоны дөрвөн талд дор хаяж x зай үлдээнэ. Энэ зайд текст, зураг, хүрээ орохгүй.
                </p>
                <Table head={["Хэлбэр", "Дэлгэц", "Хэвлэл"]} rows={LOGO_MIN} min={false} num={[1, 2]} />
              </div>
            </Grid>
            <H3>Дэвсгэр</H3>
            <Grid cols={3}>
              <div>
                <Stage bg="#fff" h={150}>
                  <Image src={IMG.wordmark} alt="" width={216} height={95} className="h-auto w-[180px]" />
                </Stage>
                <Cap>
                  <Ok>Зөв.</Ok> Цагаан эсвэл #F3F5F9.
                </Cap>
              </div>
              <div>
                <Stage bg="#0C0D11" h={150}>
                  <Image src={IMG.appIcon} alt="" width={96} height={96} className="rounded-[22px]" />
                </Stage>
                <Cap>
                  <Ok>Зөв.</Ok> Бараан дэвсгэр дээр аппын дүрсийг хэрэглэнэ.
                </Cap>
              </div>
              <div>
                <Stage bg={BLUE} h={150}>
                  <div className="rounded-[22px] bg-white px-4.5 py-3.5">
                    <Image src={IMG.wordmark} alt="" width={216} height={95} className="h-auto w-[150px]" />
                  </div>
                </Stage>
                <Cap>
                  <Ok>Зөв.</Ok> Цэнхэр дээр цагаан хавтан дотор.
                </Cap>
              </div>
            </Grid>
            <H3>Хийж болохгүй</H3>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
              {LOGO_DONT.map((d) => (
                <div key={d.t}>
                  <div className="relative grid h-[130px] place-items-center overflow-hidden rounded-[18px] border border-line" style={{ background: "bg" in d ? d.bg : "#fff" }}>
                    {"text" in d ? (
                      <span className="font-(family-name:--f-ui) text-[34px] font-bold" style={{ color: BLUE }}>
                        ZuCa
                      </span>
                    ) : (
                      <Image src={IMG.wordmark} alt="" width={216} height={95} className="h-auto w-[150px]" style={"style" in d ? d.style : undefined} />
                    )}
                    <span className="pointer-events-none absolute inset-0 opacity-85 [background:linear-gradient(to_top_right,transparent_calc(50%-1.5px),#E5484D_calc(50%-1.5px),#E5484D_calc(50%+1.5px),transparent_calc(50%+1.5px))]" />
                  </div>
                  <Cap>{d.t}</Cap>
                </div>
              ))}
            </div>
          </Chapter>

          {/* ───── 03 Маскот ───── */}
          <Chapter id="mascot" n="03" label="Маскот" title="ZuCa баавгай" lead="Баавгай бол эцэг эхтэй ярилцдаг хөтөч. Тэр өөрийгөө нэгдүгээр биеэр танилцуулна: «Сайн уу! Би ZuCa баавгай». Брэндийг танигдахуйц болгох хамгийн хүчтэй хэрэгсэл тул лого шиг л тогтвортой хэрэглэнэ.">
            <div className="grid items-center gap-6 md:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
              <div className="relative aspect-square overflow-hidden rounded-[30px]" style={{ background: BLUE }}>
                <Image src={IMG.bearWave} alt="ZuCa баавгай гараа даллаж байна" width={520} height={520} className="absolute inset-x-[2%] top-[4%] h-auto w-[96%]" />
              </div>
              <div className="flex flex-col gap-3.5">
                <H3 className="mt-0">Үргэлж хэвээр байх шинжүүд</H3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {MASCOT_TRAITS.map((t) => (
                    <div key={t.t} className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-line bg-surface-solid px-3 py-2.5 text-[13.5px] font-semibold">
                      <i className="size-[26px] shrink-0 rounded-full border-2 border-surface-solid" style={{ background: t.c }} />
                      {t.t}
                    </div>
                  ))}
                </div>
                <Muted>Хэлбэр нь 3D рендер. Малгайн бичиг унших боломжтой байх ёстой тул 48 px-ээс бага хэмжээнд аппын дүрсийг хэрэглэнэ.</Muted>
              </div>
            </div>
            <H3>Чиглэл бүрийн баавгай</H3>
            <Muted>Зургаан чиглэл бүр өөрийн хувцастай баавгайтай (CampCategoryStyle.bear). Өнгөт хавтан дээр баавгайг 24% тунгалаг цагаан дугуйн дээр тавина (CategoryBear), ингэснээр улбар шар үс дулаан дэвсгэр дээр ч ялгарна.</Muted>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {CATEGORIES.map((c) => (
                <div key={c.id} className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-surface-solid">
                  <div className="relative aspect-[4/5] overflow-hidden" style={{ background: c.hex }}>
                    <span className="absolute top-1/2 left-1/2 aspect-square w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/25" />
                    <Image src={c.img} alt={c.t} width={183} height={260} className="absolute top-[6%] left-1/2 h-[88%] w-auto max-w-none -translate-x-1/2" />
                  </div>
                  <div className="px-3 py-2.5">
                    <div className="text-[13px] font-extrabold">{c.t}</div>
                    <div className="text-[11.5px] font-semibold text-zinc-500">{c.sub}</div>
                    <div className="mt-1 font-(family-name:--f-mono) text-[10.5px] text-zinc-400">{c.hex}</div>
                  </div>
                </div>
              ))}
            </div>
            <H3>Аппад хаана гардаг вэ</H3>
            <Table head={["Байршил", "Хувилбар", "Хэмжээ", "Үүрэг"]} rows={MASCOT_PLACES} num={[2]} />
            <DoDont doTitle="Хийнэ" dontTitle="Хийхгүй" yes={MASCOT_DO} no={MASCOT_DONT} />
          </Chapter>

          {/* ───── 04 Өнгө ───── */}
          <Chapter id="color" n="04" label="Өнгө" title="Нэг цэнхэр, нэг улбар шар, бусад нь саармаг" lead="Цэнхэр нь итгэл ба үйлдэл, улбар шар нь баавгайн дулаан. Контент болон ангиллыг хатуу өнгөөр, хөвөгч хэсгийг шилээр будна. HEX дээр дарж хуулна.">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,.8fr)]">
              {PRIMARY.map((p) => (
                <div key={p.name} className="flex min-h-[230px] min-w-0 flex-col justify-between gap-4 rounded-[26px] p-4.5" style={{ background: p.hex, color: p.fg }}>
                  <div>
                    <div className="font-(family-name:--f-mono) text-[10.5px] tracking-[0.08em] uppercase opacity-85">{p.role}</div>
                    <div className="mt-1.5 font-(family-name:--f-display) text-[24px] leading-[1.1] font-semibold tracking-[-0.025em]">{p.name}</div>
                  </div>
                  <p className="text-[13px] leading-snug font-semibold opacity-95">{p.use}</p>
                  <div className="flex flex-col gap-1 font-(family-name:--f-mono) text-[12px] leading-snug">
                    <CopyBtn value={p.hex} dark={p.fg !== "#fff"} />
                    {p.meta.map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <H3>Харьцаа</H3>
            <Muted>Нэг дэлгэцийн ойролцоо харьцаа. Цэнхэр нь гол үйлдэлд хэмнэлттэй хэрэглэгдэх тусам илүү хүчтэй харагдана.</Muted>
            <div className="flex h-[46px] overflow-hidden rounded-[14px] border border-line text-[12px] font-extrabold *:flex *:min-w-0 *:items-center *:justify-center *:overflow-hidden *:whitespace-nowrap" role="img" aria-label="Өнгөний харьцаа: саармаг 60%, гадаргуу ба зураг 25%, цэнхэр 10%, улбар шар ба шар 5%">
              <div className="bg-zinc-100" style={{ flex: 60 }}>
                Саармаг дэвсгэр 60%
              </div>
              <div className="border-l border-line bg-surface-solid" style={{ flex: 25 }}>
                Гадаргуу, зураг 25%
              </div>
              <div className="text-white" style={{ flex: 10, background: BLUE }}>
                10%
              </div>
              <div style={{ flex: 5, background: ORANGE, color: INK }}>5</div>
            </div>

            <H3>Цэнхрийн шат</H3>
            <Muted>Кодонд зөвхөн 500 байгаа. Бусад нь цагаан/хар хольж гаргасан санал болгох утга: цайвар дэвсгэр, hover, дарагдсан төлөвт.</Muted>
            <Ramp steps={RAMP_BLUE} />
            <Ramp steps={RAMP_ORANGE} className="-mt-1" />

            <H3>Саармаг өнгө · Бараан ба цайвар горим</H3>
            <Muted>Апп «Mix» чиглэлтэй: танилцуулга, баталгаажуулалт цайвар, үндсэн апп анхдагчаар бараан. Хэрэглэгч Профайл эсвэл нүүрний нар/сар товчоор сольж болно (appDarkModeProvider).</Muted>
            <div className="grid gap-3 sm:grid-cols-2">
              {[MODE_DARK, MODE_LIGHT].map((m) => (
                <div key={m.title} className="flex min-w-0 flex-col gap-2 rounded-[26px] border p-4" style={{ background: m.bg, color: m.fg, borderColor: m.line }}>
                  <div className="font-(family-name:--f-mono) text-[11px] tracking-[0.08em] uppercase opacity-70">{m.title}</div>
                  {m.rows.map(([c, t, code]) => (
                    <div key={t} className="flex items-center gap-2.5 text-[13px]">
                      <i className="size-[30px] shrink-0 rounded-[10px] border border-[rgb(127_127_127/0.3)]" style={{ background: c }} />
                      {t}
                      <code className="ml-auto font-(family-name:--f-mono) text-[11.5px] opacity-80">{code}</code>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <H3>Чиглэлийн өнгө</H3>
            <Muted>Зуслан бүр зургаан чиглэлийн нэгд хамаарч, зураггүй үед тэр өнгөөр будагдана (CampCategoryStyle).</Muted>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {CATEGORIES.map((c) => (
                <ChipSwatch key={c.id} label={c.t} name={c.key} hex={c.hex} dark={"dark" in c && c.dark} />
              ))}
            </div>

            <H3>Төлөвийн өнгө</H3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {STATUS_COLORS.map((s) => (
                <ChipSwatch key={s.key} label={s.t} name={s.key} hex={s.hex} dark={"dark" in s && s.dark} />
              ))}
            </div>

            <H3>Тодосгогч (WCAG 2.1)</H3>
            <Muted>Жижиг текстэд 4.5:1, 18.66 px тод болон түүнээс дээш текстэд 3:1 шаардлагатай. Утгыг тооцоолж гаргав.</Muted>
            <Table head={["Текст / дэвсгэр", "Харьцаа", "Жижиг текст", "Том текст", "Дүгнэлт"]} rows={CONTRAST} num={[1]} />
          </Chapter>

          {/* ───── 05 Фонт ───── */}
          <Chapter
            id="type"
            n="05"
            label="Фонт"
            title="Гурван фонт, гурван үүрэг"
            lead={
              <>
                Гарчиг нь бөөрөнхий, өргөн <b>Unbounded</b>. Бүх унших текст, товч <b>Manrope</b>. Жижиг том үсгэн шошго <b>JetBrains Mono</b>. Гурвуулаа Google Fonts-д үнэгүй, аппад variable font хэлбэрээр суусан.
              </>
            }
          >
            <Grid cols={3}>
              {FONTS.map((f) => (
                <Card key={f.name} className="flex flex-col gap-3">
                  <Eyebrow>{f.role}</Eyebrow>
                  <div className="text-[64px] leading-none tracking-[-0.03em]" style={{ fontFamily: FAMILY[f.font], fontWeight: f.font === "ui" ? 800 : f.font === "mono" ? 500 : 600 }}>
                    Аа
                  </div>
                  <div>
                    <b className="text-[20px] font-semibold" style={{ fontFamily: FAMILY[f.font], fontWeight: f.font === "ui" ? 800 : 600 }}>
                      {f.name}
                    </b>
                    <p className="text-[13px] text-zinc-500">{f.spec}</p>
                  </div>
                  <div className="text-[17px] leading-normal break-words text-zinc-500" style={{ fontFamily: FAMILY[f.font], fontWeight: f.font === "mono" ? 500 : 600 }}>
                    {f.alpha}
                  </div>
                </Card>
              ))}
            </Grid>

            <H3>Үсгийн хэмжээний шат</H3>
            <Muted>Утгууд аппын кодоос (DsText.display / ui / mono). Мөрийн өндөр гарчигт 1.15–1.2, бичвэрт 1.5–1.6.</Muted>
            <Card className="px-5 py-1">
              {TYPE_SCALE.map((t) => (
                <div key={t.name} className="grid items-baseline gap-1.5 border-b border-line py-4 last:border-b-0 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4.5">
                  <div className="font-(family-name:--f-mono) text-[11px] leading-normal text-zinc-500">
                    <b className="mb-0.5 block font-(family-name:--f-ui) text-[13px] font-extrabold text-ink">{t.name}</b>
                    {t.spec}
                    {t.where && (
                      <>
                        <br />
                        {t.where}
                      </>
                    )}
                  </div>
                  <div className={cn("min-w-0 [overflow-wrap:anywhere]", t.muted && "text-zinc-500", t.ls === "0.08em" && "uppercase")} style={{ fontFamily: FAMILY[t.font], fontSize: t.size, fontWeight: t.weight, lineHeight: t.lh ?? 1.3, letterSpacing: t.ls, color: t.status }}>
                    {t.status && <i className="mr-1.5 inline-block size-[7px] rounded-full bg-current align-middle" />}
                    {t.name === "Title / Price" ? (
                      <>
                        1,150,000₮ <span className="font-(family-name:--f-ui) text-[12px] font-semibold">/ ээлж</span>
                      </>
                    ) : (
                      t.sample
                    )}
                  </div>
                </div>
              ))}
            </Card>

            <H3>Монгол үсгийн анхааруулга</H3>
            <Grid>
              <Card className="rounded-[20px] p-4">
                <Eyebrow>Unbounded</Eyebrow>
                <div className="my-1.5 font-(family-name:--f-display) text-[40px] leading-[1.1] font-semibold tracking-[-0.02em]">Ө ө Ү ү</div>
                <Cap>Unbounded-д Ө, Ү үсэг байхгүй. Апп fontFamilyFallback: [&apos;Manrope&apos;]-аар нөхдөг тул эдгээр үсэг Manrope-оор харагдана. Том гарчигт ялгаа нь мэдэгдэнэ.</Cap>
              </Card>
              <Card className="rounded-[20px] p-4">
                <Eyebrow>Manrope</Eyebrow>
                <div className="my-1.5 font-(family-name:--f-ui) text-[40px] leading-[1.1] font-extrabold tracking-[-0.02em]">Ө ө Ү ү</div>
                <Cap>Монгол кирилл бүрэн. Ө, Ү-тэй урт гарчгийг (жишээ нь «Үргэлжлүүлэх») хэвлэмэл материалд Manrope 800-аар бичиж болно.</Cap>
              </Card>
            </Grid>
            <Note>{FONT_NOTE}</Note>
          </Chapter>

          {/* ───── 06 Хэлбэр ───── */}
          <Chapter id="shape" n="06" label="Хэлбэр ба зай" title="Бөөрөнхий, зөөлөн, хүрэхэд амар" lead="Хурц булан байхгүй. Товч, шошго бүрэн бөөрөнхий; карт том радиустай. Хуруугаар дарах хэсэг бүр 44 pt-ээс багагүй.">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(118px,1fr))] gap-3">
              {RADII.map((r) => (
                <div key={r.t} className="flex min-w-0 flex-col gap-2 text-[12.5px]">
                  <i className="block h-[84px] border-2 bg-[#EAEFFD] dark:bg-[rgb(47_91_234/0.18)]" style={{ borderRadius: r.r, borderColor: BLUE }} />
                  <b className="text-[13px] font-extrabold">{r.t}</b>
                  <span className="text-zinc-500">{r.d}</span>
                </div>
              ))}
            </div>
            <H3>Хэмжээ</H3>
            <Table head={["Элемент", "Өндөр", "Радиус", "Тайлбар"]} rows={SIZES} num={[1, 2]} />
            <H3>Зай</H3>
            <Muted>Суурь алхам 4 pt. Хуудасны хажуугийн зай 20 pt. Хэсэг хоорондын зай 26–30 pt.</Muted>
            <div className="flex flex-wrap items-end gap-3.5">
              {SPACING.map((s) => (
                <div key={s} className="flex flex-col items-center gap-1.5 font-(family-name:--f-mono) text-[11px] text-zinc-500">
                  <i className="block rounded-[4px]" style={{ width: s, height: s, background: ORANGE }} />
                  {s}
                  {s === 20 ? " · gutter" : ""}
                </div>
              ))}
            </div>
          </Chapter>

          {/* ───── 07 Шил ───── */}
          <Chapter id="glass" n="07" label="Шил ба гэрэл" title="Хөвөгч хэсэг шилэн, контент хатуу өнгөтэй" lead="«Liquid glass» зөвхөн хөвөгч хэсэгт: навигаци, дугуй товч, доод самбар, хуудас, мэдээллийн самбар. Дэлгэц бүрийн ард хоёр зөөлөн гэрэл (цэнхэр, улбар шар) хөдөлж, шилэнд гэрэл тусгах зүйл өгнө.">
            <div className="relative grid min-h-[320px] place-items-center overflow-hidden rounded-[30px] bg-[#0C0D11] p-6">
              <span className="absolute -top-[140px] -left-[80px] size-[420px] rounded-full bg-[radial-gradient(circle,rgb(47_91_234/0.7),transparent_66%)]" />
              <span className="absolute -right-[60px] -bottom-[140px] size-[340px] rounded-full bg-[radial-gradient(circle,rgb(240_138_44/0.55),transparent_66%)]" />
              <div className="relative w-[min(380px,100%)] rounded-[30px] p-4.5 text-[#F2F3F6]" style={glassDark}>
                <div className="font-(family-name:--f-mono) text-[11px] tracking-[0.08em] uppercase opacity-70">Шилэн самбар · --gp</div>
                <h4 className="mt-1.5 mb-1 font-(family-name:--f-display) text-[20px] font-semibold tracking-[-0.02em]">Хэн явах вэ?</h4>
                <p className="text-[13.5px] text-[#F2F3F6]/70">Ард нь гэрэл байхад шил «амьд» харагдана. Хатуу хар дэвсгэр дээр шил саарал хавтан шиг л харагдана.</p>
                <div className="mt-3.5 flex gap-2">
                  {["back", "heart", "bell"].map((k) => (
                    <span key={k} className="grid size-11 shrink-0 place-items-center rounded-full" style={{ ...glassDark, background: "linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.04))" }}>
                      <I d={ICON_PATHS[k]} />
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <Table
              head={["Давхарга", "Бараан", "Цайвар"]}
              rows={GLASS_TABLE.map(([a, b, c]) => [a, <code key="b" className="font-(family-name:--f-mono) text-[12px]">{b}</code>, c ? <code key="c" className="font-(family-name:--f-mono) text-[12px]">{c}</code> : ""])}
            />
            <DoDont doTitle="Шил" dontTitle="Хатуу өнгө" yes={GLASS_DO} no={GLASS_DONT} />
          </Chapter>

          {/* ───── 08 Компонент ───── */}
          <Chapter id="components" n="08" label="Компонент" title="Аппын үндсэн хэсгүүд" lead="Доорх жишээнүүд энэ хуудасны өнгөний горимыг дагана. Код нь lib/core/ds/glass.dart болон camp_cards_v2.dart-д байна.">
            <Grid>
              <Comp spec="DsButton · 58 pt · pill · #2F5BEA, дээд талдаа 12% цагаан гэрэл · сүүдэр 0 12 30 #2F5BEA 40% · дарахад 0.98">
                <button type="button" className="inline-flex h-[58px] cursor-pointer items-center gap-2 rounded-full px-7 text-[16px] font-extrabold text-white transition active:scale-[0.98]" style={{ background: "linear-gradient(180deg,#4A6FEE 0%,#2F5BEA 35%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.35),0 12px 30px rgba(47,91,234,.4)" }}>
                  Бүртгүүлэх
                </button>
              </Comp>
              <Comp spec="DsSoftButton · 50 pt · surface, сонгогдвол урвуу өнгө">
                <button type="button" className="h-[50px] cursor-pointer rounded-full bg-surface-solid px-5.5 text-[14px] font-extrabold">
                  Зуслан хайх
                </button>
                <button type="button" className="h-[50px] cursor-pointer rounded-full bg-neutral-900 px-5.5 text-[14px] font-extrabold text-white dark:bg-white dark:text-neutral-900">
                  Нүүр
                </button>
              </Comp>
              <Comp spec="DsChip · 38 pt · сонгогдвол урвуу эсвэл ангиллын өнгө">
                <Chip on>Бүгд</Chip>
                <Chip>Улаанбаатар</Chip>
                <Chip style={{ background: "#1FA463", color: "#fff", borderColor: "transparent" }}>Спорт</Chip>
              </Comp>
              <Comp spec="DsSegmented · 46 pt шилэн · гулсагч 320 мс easeOutBack">
                <div className="glass flex h-[46px] w-[min(360px,100%)] rounded-full p-1 *:grid *:flex-1 *:place-items-center *:rounded-full *:text-[13px] *:font-extrabold">
                  <span className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">Тойм</span>
                  <span>Ээлж</span>
                  <span>Сэтгэгдэл</span>
                </div>
              </Comp>
              <Comp spec="DsStatus · 7 pt цэг + Manrope 800 · 12" column>
                <Status c="#23864B">Бүртгэл нээлттэй</Status>
                <Status c="#B65E0D">10.15-нд нээгдэнэ</Status>
                <Status c="#6F7685">Ээлж дүүрсэн</Status>
              </Comp>
              <Comp spec="DsTag · 26–30 pt · хатуу өнгө">
                <Pill style={{ background: "#34C46E", color: INK }}>Баталгаажсан</Pill>
                <Pill style={{ background: "#E2602B", color: "#fff" }}>Адал явдал</Pill>
                <Pill className="bg-[#EAEFFD] dark:bg-[rgb(47_91_234/0.18)]" style={{ color: BLUE }}>
                  ✓ 6–18 хамрана
                </Pill>
              </Comp>
              <Comp spec="CampListCard · 26 радиус · зураг 104×128 · зураггүй бол ангиллын өнгө + судал + лого">
                <div className="flex w-[min(380px,100%)] gap-3 rounded-[26px] border border-line bg-surface-solid p-2">
                  <div className="relative grid h-32 w-[104px] shrink-0 place-items-center rounded-[20px]" style={{ background: "repeating-linear-gradient(135deg,rgba(255,255,255,.08) 0 12px,rgba(255,255,255,0) 12px 24px),#1FA463" }}>
                    <div className="grid size-16 place-items-center rounded-[18px] bg-white font-(family-name:--f-display) text-[20px] font-bold text-[#1FA463]">Б</div>
                    <span className="absolute top-1.5 left-1.5 grid size-[30px] place-items-center rounded-full text-white" style={glassOnColor}>
                      <I d={ICON_PATHS.heart} size={15} />
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1 pr-1">
                    <b className="text-[15px] leading-tight font-extrabold">Баянгол зуслан</b>
                    <span className="text-[12px] font-semibold text-zinc-500">Улаанбаатар · 7–14 нас</span>
                    <Status c="#23864B" small>
                      Бүртгэл нээлттэй
                    </Status>
                    <span className="mt-2 font-(family-name:--f-display) text-[15px] font-semibold">1,150,000₮</span>
                    <span className="text-[12px] font-semibold text-zinc-500">★ 4.8 (126)</span>
                  </div>
                </div>
              </Comp>
              <Comp spec="GlassNavBar · 66 pt шилэн · зөвхөн дүрс · идэвхтэй дугуй 50 pt урвуу өнгөтэй · улбар шар тоо">
                <div className="glass flex h-[66px] w-[min(360px,100%)] items-center justify-around rounded-full px-1">
                  {(["house", "search", "heart", "file-text", "user"] as const).map((k, i) => (
                    <span key={k} className={cn("relative grid size-[50px] place-items-center rounded-full", i === 0 && "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900")}>
                      <I d={ICON_PATHS[k]} />
                      {k === "heart" && (
                        <em className="absolute top-0.5 right-0.5 min-w-[18px] rounded-full border-2 border-canvas px-1 text-center text-[10px] leading-[14px] font-extrabold text-white not-italic" style={{ background: ORANGE }}>
                          2
                        </em>
                      )}
                    </span>
                  ))}
                </div>
              </Comp>
            </Grid>
          </Chapter>

          {/* ───── 09 Дүрс ───── */}
          <Chapter
            id="icons"
            n="09"
            label="Дүрс тэмдэг"
            title="Lucide, 1.75 зураасны зузаан"
            lead={
              <>
                Бүх дүрс{" "}
                <a href="https://lucide.dev" target="_blank" rel="noreferrer" className="underline" style={{ color: BLUE }}>
                  Lucide
                </a>{" "}
                сангаас, 24 × 24 сүлжээ, бөөрөнхий төгсгөлтэй. Өнгө нь хажуугийн текстийн өнгийг дагана. SVG файлууд assets/icons/-д, нэрс AppIcons-д.
              </>
            }
          >
            <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2.5">
              {Object.entries(ICON_PATHS)
                .filter(([k]) => k !== "back" && k !== "bell")
                .map(([k, d]) => (
                  <div key={k} className="flex min-w-0 flex-col items-center gap-2 rounded-[18px] border border-line bg-surface-solid px-1.5 pt-3.5 pb-2.5 text-center font-(family-name:--f-mono) text-[10.5px] text-zinc-500 [overflow-wrap:anywhere]">
                    <I d={d} size={26} className="text-ink" />
                    {k}
                  </div>
                ))}
            </div>
            <Table head={["Хэрэглээ", "Хэмжээ"]} rows={ICON_SIZES} min={false} num={[1]} />
          </Chapter>

          {/* ───── 10 Зураг ───── */}
          <Chapter id="imagery" n="10" label="Зураг" title="Зуслангийн бодит зураг эхэнд" lead="Зуслан зурагтай бол логоны оронд зураг бүтэн дүүргэж харагдана, лого жижиг цагаан тэмдэг болон буланд үлдэнэ. Зураггүй үед ангиллын өнгө, 135° судал, голдоо логотой.">
            <Grid>
              <div>
                <div className="relative flex h-[300px] flex-col justify-end overflow-hidden rounded-[30px]" style={{ background: "linear-gradient(180deg,#9CC6F2 0%,#BFE0F7 38%,#7FB36B 39%,#5E9A50 70%,#3F7A3A 100%)" }}>
                  <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.15)_0%,transparent_35%,rgb(0_0_0/0.6)_100%)]" />
                  <span className="absolute top-4 right-4 grid size-10 place-items-center rounded-[11px] bg-white font-(family-name:--f-display) text-[13px] font-bold" style={{ color: BLUE }}>
                    ZC
                  </span>
                  <Plate t="Баянгол зуслан" s="Улаанбаатар · 7–14 нас" />
                </div>
                <Cap>
                  <b>Зурагтай:</b> дээрээс 15% бараан → 35%-д тунгалаг → доор 60% бараан. Текст цагаан, шилэн хавтан дээр. Логоны тэмдэг цагаан, булан 28%.
                </Cap>
              </div>
              <div>
                <div className="relative flex h-[300px] flex-col justify-end overflow-hidden rounded-[30px]" style={{ background: "repeating-linear-gradient(135deg,rgba(255,255,255,.08) 0 12px,rgba(255,255,255,0) 12px 24px),#E2602B" }}>
                  <span className="absolute top-[30%] left-1/2 grid size-[104px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[29px] bg-white font-(family-name:--f-display) text-[26px] font-bold text-[#E2602B] shadow-[0_8px_20px_rgb(0_0_0/0.25)]">Л</span>
                  <Plate t="Нарс зуслан" s="Сэлэнгэ · 7–15 нас" />
                </div>
                <Cap>
                  <b>Зураггүй:</b> ангиллын өнгө + цагаан 8% судал (12 px зураас / 24 px алхам, 135°). Лого 10% дотоод зайтай цагаан хавтанд.
                </Cap>
              </div>
            </Grid>
            <DoDont doTitle="Сонгох зураг" dontTitle="Зайлсхийх" yes={IMAGE_DO} no={IMAGE_DONT} />
          </Chapter>

          {/* ───── 11 Хөдөлгөөн ───── */}
          <Chapter id="motion" n="11" label="Хөдөлгөөн" title="Богино, уян, утгатай" lead="Хөдөлгөөн юу болсныг тайлбарлана: товч дарагдлаа, сонголт шилжлээ, дэлгэц солигдлоо. «Хөдөлгөөн багасгах» тохиргоог асаасан бол бүгд унтарна.">
            <div className="flex flex-wrap gap-4">
              {MOTION_DEMOS.map((m) => (
                <MotionDemo key={m.t} {...m} />
              ))}
            </div>
            <Table head={["Үйлдэл", "Хугацаа", "Муруй", "Хаана"]} rows={MOTION_TABLE} num={[1]} />
          </Chapter>

          {/* ───── 12 Бичвэр ───── */}
          <Chapter id="voice" n="12" label="Бичвэр" title="Ухаалаг найз шиг ярина" lead="ZuCa эцэг эхтэй «та»-гаар, богино өгүүлбэрээр, баримт тоогоор ярина. Баавгай ярихдаа нэгдүгээр биеэр, урам өгнө.">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
              {BUBBLES.map((b) => (
                <div key={b} className="flex items-end gap-2.5">
                  <Image src={IMG.bearTalk} alt="" width={64} height={64} className="size-16 shrink-0" />
                  <div className="glass min-w-0 flex-1 rounded-[22px] rounded-bl-[6px] px-4 py-3.5 text-[15px] leading-snug font-bold">{b}</div>
                </div>
              ))}
            </div>
            <Table head={["Нөхцөл", "Зөв", "Буруу"]} rows={VOICE_TABLE} />
            <H3>Тоо, огноо бичих</H3>
            <Table head={["Төрөл", "Хэлбэр", "Дүрэм"]} rows={NUMBER_RULES} num={[1]} />
          </Chapter>

          {/* ───── 13 Код ───── */}
          <Chapter id="tokens" n="13" label="Код" title="Токен хаана байдаг вэ" lead="Аппын бүх утга lib/core/ds/ дотор. Вэб, маркетингийн баг доорх CSS хувьсагчийг шууд хуулж ашиглаж болно.">
            <Table head={["Файл", "Агуулга"]} rows={TOKEN_FILES.map(([f, d]) => [<code key="f" className="font-(family-name:--f-mono) text-[12px]">{f}</code>, d])} />
            <pre className="scroll-thin overflow-x-auto rounded-[20px] bg-[#0F1117] px-5 py-4.5 font-(family-name:--f-mono) text-[12.5px] leading-[1.65] font-medium text-[#E6E8EE] dark:bg-[#07080B]">{CSS_TOKENS}</pre>
            <CopyBtn value={CSS_TOKENS} label="CSS хуулах" className="h-[50px] rounded-full border border-line bg-surface-solid px-5.5 font-(family-name:--f-ui) text-[14px] font-extrabold" />
          </Chapter>

          {/* ───── 14 Засах ───── */}
          <Chapter id="notes" n="14" label="Засах зүйлс" title="Кодноос олдсон зөрчлүүд" lead="Брэнд нэг дуу хоолойтой болохын тулд дараах зүйлсийг цэгцлэх хэрэгтэй.">
            <Grid>
              {ISSUES.map((i) => (
                <Card key={i.t}>
                  <Eyebrow tone={i.lvl === "Өндөр" ? "bad" : i.lvl === "Дунд" ? "orange" : undefined}>{i.lvl}</Eyebrow>
                  <H3 className="mt-2">{i.t}</H3>
                  <Muted className="mt-2">{i.d}</Muted>
                </Card>
              ))}
            </Grid>
            <Note>{ISSUES_NOTE}</Note>
          </Chapter>

          <footer className="flex flex-wrap items-center gap-3 pt-2 text-[13px] text-zinc-500">
            <Image src={IMG.bearTalk} alt="" width={44} height={44} className="size-11" />
            <span>{BRAND.footer}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

/* ───────── Хуудасны жижиг туслахууд ───────── */

function Stage({ bg, h = 220, children }: { bg: string; h?: number; children: React.ReactNode }) {
  return (
    <div className="grid place-items-center rounded-[30px] border border-line p-7" style={{ background: bg, minHeight: h }}>
      {children}
    </div>
  );
}

function Dl({ href }: { href: string }) {
  return (
    <a href={href} download title="Татах" className="grid size-7 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200">
      <Download size={13} />
    </a>
  );
}

function Comp({ spec, column, children }: { spec: string; column?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className={cn("relative flex flex-wrap gap-3 overflow-hidden rounded-3xl border border-line bg-canvas p-5.5", column ? "flex-col items-start gap-2" : "items-center")}>{children}</div>
      <div className="font-(family-name:--f-mono) text-[11.5px] leading-relaxed text-zinc-500">{spec}</div>
    </div>
  );
}

function Chip({ on, style, children }: { on?: boolean; style?: CSSProperties; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-[38px] items-center rounded-full border border-line px-4 text-[13px] font-bold", on ? "border-transparent bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-surface-solid")} style={style}>
      {children}
    </span>
  );
}

function Status({ c, small, children }: { c: string; small?: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-extrabold", small ? "text-[11.5px]" : "text-[12px]")} style={{ color: c }}>
      <i className="size-[7px] rounded-full bg-current" />
      {children}
    </span>
  );
}

function Pill({ className, style, children }: { className?: string; style?: CSSProperties; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-extrabold", className)} style={style}>
      {children}
    </span>
  );
}

function Plate({ t, s }: { t: string; s: string }) {
  return (
    <div className="relative m-2 rounded-[22px] px-3.5 py-3 text-white" style={{ ...glassOnColor, backdropFilter: "blur(18px) saturate(1.8)", WebkitBackdropFilter: "blur(18px) saturate(1.8)" }}>
      <b className="block font-(family-name:--f-display) text-[17px] font-semibold tracking-[-0.02em]">{t}</b>
      <span className="text-[12px] font-bold">{s}</span>
    </div>
  );
}

function MotionDemo({ t, ease, ms, s }: { t: string; ease: string; ms: number; s: string }) {
  const [on, setOn] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const w = (track.current?.clientWidth ?? 240) - 40;
  return (
    <button
      type="button"
      onClick={() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        setOn((v) => !v);
      }}
      className="flex min-w-0 flex-1 basis-[200px] cursor-pointer flex-col gap-3 rounded-[22px] border border-line bg-surface-solid p-4 text-left"
    >
      <b className="text-[14px] font-extrabold">{t}</b>
      <div ref={track} className="relative h-10 rounded-full bg-zinc-100">
        <i className="absolute top-1 left-1 size-8 rounded-full" style={{ background: BLUE, transition: `transform ${ms}ms ${ease}`, transform: on ? `translateX(${w}px)` : "translateX(0)" }} />
      </div>
      <span className="font-(family-name:--f-mono) text-[11.5px] text-zinc-500">{s}</span>
    </button>
  );
}
