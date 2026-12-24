"use client";

import { Fragment, type ReactNode } from "react";
import { BLANK, noBreak } from "@/lib/office/report";
import { cn } from "@/lib/utils";

/** Бүтэн том үсгээр бичсэн кирилл гарчгийг энгийн болгоно; ZUCA, FB/IG зэрэг латин товчлолд хүрэхгүй */
const soften = (s: string) => (/[A-Z]/.test(s) ? s : s.charAt(0) + s.slice(1).toLowerCase());
const HEAD = /^([А-ЯӨҮЁA-Z\d][А-ЯӨҮЁA-Z\d\s/«»—–,.()&-]{2,70}?)(?:\s*\(([^)]{1,60})\))?:\s*(.*)$/;
/** Хоёр цэггүй, бүтэн том үсгээр бичсэн мөр: «КАРТ 1 — MAKE IT, FREEZE IT (1/2)» */
const CAPS = /^(?=(?:.*[А-ЯӨҮЁA-Z]){4})[А-ЯӨҮЁA-Z\d\s/«»—–,.()&-]{6,80}$/;

/**
 * Агентын бичвэрийг баримт шиг уншуулна: гарчиг, жагсаалт, догол мөр.
 * answers/onAnswer өгвөл «[Орших: …]» хоосон зайг газар дээр нь бөглөнө.
 */
export function DocText({ text, answers, onAnswer, className }: { text: string; answers?: Record<number, string>; onAnswer?: (i: number, v: string) => void; className?: string }) {
  let blank = 0;
  const inline = (s: string): ReactNode => {
    const out: ReactNode[] = [];
    let last = 0;
    for (const m of s.matchAll(BLANK)) {
      const i = blank++;
      const label = m[1].replace(/[.…\s]/g, "") ? m[1].trim() : "хариулт";
      out.push(noBreak(s.slice(last, m.index)));
      last = m.index! + m[0].length;
      out.push(
        onAnswer ? (
          <input
            key={i}
            value={answers?.[i] ?? ""}
            onChange={(e) => onAnswer(i, e.target.value)}
            placeholder={label}
            title={label}
            aria-label={label}
            style={{ width: `${Math.max(9, (answers?.[i] || label).length + 2)}ch` }}
            className="mx-0.5 max-w-full rounded-md border-b-2 border-amber-400 bg-amber-50 px-1.5 py-px text-zinc-900 outline-none placeholder:text-amber-800/80 focus:bg-amber-100"
          />
        ) : (
          <mark key={i} className="rounded-md bg-amber-50 px-1.5 text-amber-800">
            {label}
          </mark>
        ),
      );
    }
    out.push(noBreak(s.slice(last)));
    return out.map((x, i) => <Fragment key={i}>{x}</Fragment>);
  };

  return (
    <div className={cn("text-[15px] leading-[1.65] break-words text-zinc-800", className)}>
      {text.split("\n").map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-3" />;
        if (/^-{3,}$/.test(line)) return <hr key={i} className="my-5 border-line" />;
        const h = HEAD.exec(line);
        if (h)
          return (
            <Fragment key={i}>
              <h4 className="mt-3 font-semibold text-zinc-950 first:mt-0">
                {soften(h[1])}
                {h[2] ? ` (${h[2]})` : ""}
              </h4>
              {h[3] && <p>{inline(h[3])}</p>}
            </Fragment>
          );
        if (CAPS.test(line))
          return (
            <h4 key={i} className="mt-3 font-semibold text-zinc-950 first:mt-0">
              {line}
            </h4>
          );
        const li = /^([•\-–]|\d{1,2}[.)])\s+(.*)$/.exec(line);
        if (li)
          return (
            <div key={i} className="flex gap-2.5 py-0.5">
              <span className="tabular min-w-4 shrink-0 text-zinc-400">{/\d/.test(li[1]) ? li[1].replace(")", ".") : "•"}</span>
              <span className="min-w-0 flex-1">{inline(li[2])}</span>
            </div>
          );
        return <p key={i}>{inline(line)}</p>;
      })}
    </div>
  );
}
