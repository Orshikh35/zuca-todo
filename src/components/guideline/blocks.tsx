"use client";

import { Check, Copy } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Брэндбукийн дотоод хувьсагч — хуудасны wrapper дээр тавигдана */
export const BLUE = "#2F5BEA";
export const ORANGE = "#F08A2C";
export const INK = "#121620";

export function Eyebrow({ children, tone, className }: { children: ReactNode; tone?: "blue" | "ok" | "bad" | "orange"; className?: string }) {
  return (
    <div
      className={cn(
        "font-(family-name:--f-mono) text-[11px] font-medium tracking-[0.08em] uppercase",
        tone === "blue" ? "text-(--zb)" : tone === "ok" ? "text-[#23864B] dark:text-[#34C46E]" : tone === "bad" ? "text-[#E5484D]" : tone === "orange" ? "text-(--zo)" : "text-zinc-500",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Бүлэг: eyebrow + h2 + lead, дараа нь агуулга */
export function Chapter({ id, n, label, title, lead, children }: { id: string; n: string; label: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="flex min-w-0 scroll-mt-28 flex-col gap-4 lg:scroll-mt-8">
      <div className="mb-1 flex flex-col gap-2.5">
        <Eyebrow tone="blue">
          {n} · {label}
        </Eyebrow>
        <h2 className="font-(family-name:--f-display) text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] text-balance sm:text-[34px]">{title}</h2>
        {lead && <p className="max-w-[62ch] text-[16px] leading-relaxed text-zinc-500 sm:text-[17px]">{lead}</p>}
      </div>
      {children}
    </section>
  );
}

export function H3({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cn("mt-6 font-(family-name:--f-display) text-[19px] leading-tight font-semibold tracking-[-0.02em]", className)}>{children}</h3>;
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("max-w-[66ch] text-zinc-500", className)}>{children}</p>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="max-w-[66ch] border-l-[3px] border-(--zb) py-1 pl-3.5 text-zinc-500">{children}</p>;
}

export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn("min-w-0 rounded-[26px] border border-line bg-surface-solid p-5", className)} style={style}>
      {children}
    </div>
  );
}

export function Grid({ cols = 2, children, className }: { cols?: 2 | 3 | 4; children: ReactNode; className?: string }) {
  const c = { 2: "grid-cols-[repeat(auto-fit,minmax(260px,1fr))]", 3: "grid-cols-[repeat(auto-fit,minmax(200px,1fr))]", 4: "grid-cols-[repeat(auto-fit,minmax(150px,1fr))]" }[cols];
  return <div className={cn("grid gap-3.5 *:min-w-0", c, className)}>{children}</div>;
}

const CELL_TONE = (v: string) => (v === "AA" || v === "AAA" ? "font-extrabold text-[#23864B] dark:text-[#34C46E]" : v === "Унана" ? "font-extrabold text-[#E5484D]" : "");

export function Table({ head, rows, min = true, num }: { head: readonly string[]; rows: readonly (readonly ReactNode[])[]; min?: boolean; num?: number[] }) {
  return (
    <div className="overflow-x-auto rounded-[20px] border border-line bg-surface-solid">
      <table className={cn("w-full border-collapse text-[14px]", min && "min-w-[560px]")}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="border-b border-line bg-zinc-100 px-3.5 py-2.5 text-left font-(family-name:--f-mono) text-[10.5px] font-medium tracking-[0.08em] text-zinc-500 uppercase">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="[&:last-child>td]:border-b-0">
              {r.map((c, j) => (
                <td key={j} className={cn("border-b border-line px-3.5 py-2.5 align-top", num?.includes(j) && "tabular whitespace-nowrap", typeof c === "string" && CELL_TONE(c))}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DoDont({ doTitle = "Зөв", dontTitle = "Буруу", yes, no }: { doTitle?: string; dontTitle?: string; yes: readonly string[]; no: readonly string[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
      {[
        { t: doTitle, tone: "ok" as const, items: yes },
        { t: dontTitle, tone: "bad" as const, items: no },
      ].map((b) => (
        <div key={b.t} className="flex min-w-0 flex-col gap-2 rounded-[22px] border border-line bg-surface-solid px-4.5 py-4">
          <Eyebrow tone={b.tone}>{b.t}</Eyebrow>
          <ul className="flex list-disc flex-col gap-1.5 pl-4.5 text-[14px]">
            {b.items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** HEX, CSS утгыг дарж хуулна */
export function CopyBtn({ value, label, dark, className }: { value: string; label?: ReactNode; dark?: boolean; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        } catch {
          /* clipboard хаалттай — юу ч хийхгүй */
        }
      }}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 self-start rounded-[9px] px-2.5 py-1 font-(family-name:--f-mono) text-[12.5px] font-medium transition hover:brightness-95",
        dark ? "bg-[#121620]/10" : "bg-white/20",
        className,
      )}
    >
      {done ? <Check size={12} /> : <Copy size={12} />}
      {done ? "Хуулагдлаа" : (label ?? value)}
    </button>
  );
}

/** Жижиг өнгөний чип: дээр нь өнгө, доор нэр + HEX */
export function ChipSwatch({ label, name, hex, bg, dark }: { label: string; name: string; hex: string; bg?: string; dark?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      title="HEX хуулах"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(hex.split(" ")[0]);
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        } catch {}
      }}
      className="flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-[20px] border border-line bg-surface-solid text-left transition hover:-translate-y-0.5 hover:shadow-card"
    >
      <div className="flex h-[84px] items-end p-2.5 text-[12px] font-extrabold" style={{ background: bg ?? hex, color: dark ? INK : "#fff" }}>
        {label}
      </div>
      <div className="flex flex-col gap-0.5 px-3 py-2.5 text-[13px]">
        <b className="font-extrabold">{name}</b>
        <span className="font-(family-name:--f-mono) text-[11.5px] text-zinc-500">{done ? "Хуулагдлаа" : hex}</span>
      </div>
    </button>
  );
}

export function Ramp({ steps, className }: { steps: readonly (readonly [string, string])[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-4 overflow-hidden rounded-[18px] border border-line sm:grid-cols-8", className)}>
      {steps.map(([n, hex], i) => {
        const light = i < 4;
        return (
          <div
            key={n}
            className="flex h-[74px] min-w-0 flex-col justify-end p-2 font-(family-name:--f-mono) text-[10.5px] leading-tight"
            style={{ background: hex, color: light ? INK : "#fff", boxShadow: n === "500" ? `inset 0 0 0 3px ${INK}` : undefined }}
          >
            {n}
            <br />
            {hex}
          </div>
        );
      })}
    </div>
  );
}

export function Cap({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-2 text-[13px] leading-snug text-zinc-500", className)}>{children}</p>;
}

export function Ok({ children }: { children: ReactNode }) {
  return <b className="font-extrabold text-[#23864B] dark:text-[#34C46E]">{children}</b>;
}

/** Lucide маягийн 24×24 зураасан дүрс */
export function I({ d, size = 20, className }: { d: string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={cn("shrink-0", className)} dangerouslySetInnerHTML={{ __html: d }} />
  );
}

export const ICON_PATHS: Record<string, string> = {
  house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  "file-text": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  tent: '<path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/>',
  dumbbell: '<path d="M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z"/><path d="m2.5 21.5 1.4-1.4"/><path d="m20.1 3.9 1.4-1.4"/><path d="M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z"/><path d="m9.6 14.4 4.8-4.8"/>',
  languages: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
  palette: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
  microscope: '<path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>',
  "hand-heart": '<path d="M11 14h2a2 2 0 0 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m14.45 13.39 5.05-4.694C20.196 8 21 6.85 21 5.75a2.75 2.75 0 0 0-4.797-1.837.276.276 0 0 1-.406 0A2.75 2.75 0 0 0 11 5.75c0 1.2.802 2.248 1.5 2.946L16 11.95"/><path d="m2 15 6 6"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a1 1 0 0 0-2.75-2.91"/>',
  sparkles: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  "map-pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  sliders: '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
};

/** Шилэн гадаргуу — бараан дэвсгэр дээр */
export const glassDark: CSSProperties = {
  background: "linear-gradient(160deg,rgba(255,255,255,.11),rgba(255,255,255,.03))",
  border: "1px solid rgba(255,255,255,.18)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.28),0 18px 40px rgba(0,0,0,.4)",
  backdropFilter: "blur(22px) saturate(1.6)",
  WebkitBackdropFilter: "blur(22px) saturate(1.6)",
};
/** Өнгөн дээрх шил (зураг, ангиллын хавтан) */
export const glassOnColor: CSSProperties = {
  background: "linear-gradient(135deg,rgba(255,255,255,.32),rgba(255,255,255,.08))",
  border: "1px solid rgba(255,255,255,.38)",
  backdropFilter: "blur(14px)",
  WebkitBackdropFilter: "blur(14px)",
};
