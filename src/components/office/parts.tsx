"use client";

import { noBreak } from "@/lib/office/report";
import { cn } from "@/lib/utils";

/** Нэрийн эхний үсэг. Өнгө биш, нэр ялгана; цэнхэр цэг = яг одоо ажиллаж байна. */
export function Face({ name, busy, size = 36 }: { name: string; busy?: boolean; size?: number }) {
  return (
    <span className="relative shrink-0" style={{ width: size, height: size }} aria-hidden>
      <span className="grid size-full place-items-center rounded-full bg-zinc-100 font-medium text-zinc-700" style={{ fontSize: size * 0.4 }}>
        {name.slice(0, 1)}
      </span>
      {busy && <span className="absolute right-0 bottom-0 size-2.5 animate-pulse rounded-full bg-brand-500 ring-2 ring-surface-solid" />}
    </span>
  );
}

/** «Гол санаа: тайлбар» хэлбэрийн өгүүлбэрийн эхний хэсгийг тодруулна */
export function Lead({ text: raw, className }: { text: string; className?: string }) {
  const text = noBreak(raw);
  const m = /^(.{8,90}?):\s+(.+)$/s.exec(text);
  if (!m) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      {m[1]}. <span className="font-normal text-zinc-500">{m[2].charAt(0).toUpperCase() + m[2].slice(1)}</span>
    </span>
  );
}

export function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={className}>
      <h3 className="mb-2.5 text-[13px] font-medium text-zinc-500">{title}</h3>
      {children}
    </section>
  );
}

export const rowBtn = cn("block w-full cursor-pointer text-left transition hover:bg-zinc-100/70 focus-visible:bg-zinc-100 focus-visible:outline-none");
