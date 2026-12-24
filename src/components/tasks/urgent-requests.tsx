"use client";

import { ArrowRight, Check, Hand, Phone, Tent } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Select } from "@/components/ui";
import { useStore } from "@/lib/data/store";
import { isAdmin, isApproved } from "@/lib/permissions";
import { isDoubtful, messageIn, openRequests, phoneIn, SOON_DAYS, waitingDays, weakShifts } from "@/lib/requests";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useZucaLive } from "@/lib/zuca/hooks";

/**
 * Хуудасны хамгийн дээр: эцэг эх, сургуулийн хариу хүлээж буй хүсэлт (захиалга алдах эрсдэлтэй ажил).
 * Хүсэлт байхгүй бол огт харагдахгүй.
 */
export function UrgentRequests({ onOpen, className }: { onOpen: (t: Task) => void; className?: string }) {
  const { tasks, me } = useStore();
  const { shifts } = useZucaLive();
  const admin = isAdmin(me);
  const list = useMemo(() => openRequests(tasks), [tasks]);
  const weak = useMemo(() => weakShifts(shifts), [shifts]);
  const showWeak = admin && weak.count > 0;
  if (!list.length && !showWeak) return null;

  const real = list.filter((t) => !isDoubtful(t));
  const orphan = real.filter((t) => !t.assignee_id).length;
  const doubtful = list.length - real.length;

  return (
    <section aria-label="Хариу хүлээж буй захиалга" className={cn("glass mb-5 rounded-[1.75rem] p-5 ring-1 ring-red-500/40 sm:p-6", className)}>
      {list.length > 0 && (
        <>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-lg font-semibold tracking-tight">Эхлээд эдэнд хариу өгөөрэй</h2>
            <p className="text-sm text-zinc-500">
              {[
                real.length > 0 && `${real.length} хүсэлт хүлээж байна`,
                orphan > 0 && `${orphan} нь хариуцагчгүй`,
                doubtful > 0 && `${doubtful} нь туршилт байж магадгүй`,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
          <ul className="mt-3 divide-y divide-zinc-100">
            {list.map((t) => (
              <RequestRow key={t.id} t={t} admin={admin} onOpen={() => onOpen(t)} />
            ))}
          </ul>
        </>
      )}
      {showWeak && (
        <Link
          href="/camps"
          className={cn("flex items-center gap-3 text-sm hover:underline", list.length > 0 && "mt-1 border-t border-zinc-100 pt-4")}
        >
          <Tent size={16} className="shrink-0 text-zinc-500" />
          <span className="min-w-0 flex-1">
            {SOON_DAYS} хоногт эхлэх {weak.count} ээлж сул байна: {weak.capacity} суудлаас {weak.booked} нь захиалагдсан
          </span>
          <ArrowRight size={14} className="shrink-0 text-zinc-500" />
        </Link>
      )}
    </section>
  );
}

function RequestRow({ t, admin, onOpen }: { t: Task; admin: boolean; onOpen: () => void }) {
  const { me, profiles, profileById, campById, updateTask, toast } = useStore();
  const days = waitingDays(t.created_at);
  const phone = phoneIn(t.description);
  const message = messageIn(t.description);
  const camp = t.camp_id ? campById.get(t.camp_id) : null;
  const owner = t.assignee_id ? profileById.get(t.assignee_id) : null;
  const doubt = isDoubtful(t);
  const sub = [doubt ? "Туршилт байж магадгүй, эхлээд шалгаарай" : null, camp?.name, t.status === "in_progress" ? "Хийж байна" : t.status === "review" ? "Шалгаж байна" : null].filter(Boolean).join(" · ");
  const btn = "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition";

  const resolve = async () => {
    const prev = t.status;
    await updateTask(t.id, { status: "done" });
    toast("Хүсэлтийг шийдсэн болголоо", "ok", { label: "Буцаах", run: () => void updateTask(t.id, { status: prev }) });
  };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5">
      <button onClick={onOpen} className="flex min-w-0 flex-[1_1_320px] cursor-pointer items-center gap-4 text-left">
        <span className={cn("w-14 shrink-0 text-center", days >= 1 && !doubt ? "text-red-600" : "text-zinc-500")}>
          <span className={cn("tabular block leading-none font-semibold", days ? "text-2xl" : "text-sm")}>{days || "Шинэ"}</span>
          {days > 0 && <span className="mt-1 block text-[11px]">хоног</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm leading-snug font-medium">{t.title}</span>
          {message && <span className="mt-0.5 line-clamp-2 text-sm text-zinc-600">«{message}»</span>}
          {sub && <span className="mt-0.5 block truncate text-xs text-zinc-500">{sub}</span>}
        </span>
      </button>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        {phone && (
          <a href={`tel:${phone}`} className={cn(btn, "shrink-0 bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200")}>
            <Phone size={14} /> <span className="tabular">{phone.slice(0, 4)} {phone.slice(4)}</span>
          </a>
        )}
        {admin ? (
          <Select
            aria-label="Хариуцагч"
            value={t.assignee_id ?? ""}
            onChange={(e) => void updateTask(t.id, { assignee_id: e.target.value || null })}
            className={cn("h-9 min-w-0 flex-1 rounded-full px-3.5 text-sm sm:w-40 sm:flex-none", owner ? "bg-zinc-100" : "bg-red-50 text-red-700")}
          >
            <option value="">Хариуцагч</option>
            {profiles
              .filter((p) => (p.active && isApproved(p)) || p.id === t.assignee_id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
          </Select>
        ) : (
          !owner &&
          me && (
            <button onClick={() => void updateTask(t.id, { assignee_id: me.id })} className={cn(btn, "bg-zinc-100 hover:bg-zinc-200")}>
              <Hand size={14} /> Би авъя
            </button>
          )
        )}
        <button onClick={() => void resolve()} aria-label="Шийдсэн" className={cn(btn, "shrink-0 bg-zinc-100 hover:bg-zinc-200")}>
          <Check size={14} /> <span className="hidden sm:inline">Шийдсэн</span>
        </button>
      </div>
    </li>
  );
}
