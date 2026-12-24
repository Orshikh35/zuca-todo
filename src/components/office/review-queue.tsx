"use client";

import { Check, ChevronLeft, Copy, ExternalLink, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Card } from "@/components/ui";
import { isPosterLink } from "@/lib/office/poster";
import { BLANK, blankNotes, dueGroup, fillBlanks, GROUP_LABEL, noBreak, sortQueue, splitTitle } from "@/lib/office/report";
import { safeLink, type OfficeAgentRow, type OfficeLog } from "@/lib/office/team";
import { cn, relativeTime } from "@/lib/utils";
import { DocText } from "./doc-text";
import { rowBtn } from "./parts";

export type ReviewAction = "approve" | "reject" | "revise" | "task";
const DONE_LABEL: Record<ReviewAction, string> = { approve: "Зөвшөөрлөө", reject: "Хаалаа", revise: "Засуулахаар буцаалаа", task: "Ажил болгож өглөө" };
const STATUS: Record<string, string> = { approved: "Зөвшөөрсөн", rejected: "Хаасан", expired: "Засуулсан" };

/**
 * Зөвшөөрөл — нэг удаад нэг ноорог. Зүүн талд дараалал, баруун талд баримт ба шийдвэр.
 * Шийдмэгц дараагийнх нь нээгдэнэ, сүүлийн шийдвэрийг буцааж болно. «[Орших: …]» хоосон зайг газар дээр нь бөглөнө.
 */
export function ReviewQueue({
  pending,
  decided,
  agents,
  people,
  filter,
  setFilter,
  onDecide,
  onUndo,
  onView,
}: {
  pending: OfficeLog[];
  /** Сүүлд шийдсэн */
  decided: OfficeLog[];
  agents: OfficeAgentRow[];
  /** Ажил оноож болох ажилтнууд */
  people: { id: string; name: string }[];
  filter: string;
  setFilter: (agent: string) => void;
  onDecide: (ids: string[], action: ReviewAction, feedback?: string, assigneeId?: string) => Promise<boolean>;
  onUndo: (ids: string[]) => Promise<boolean>;
  onView: (l: OfficeLog) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  /** Утсан дээр баримт бүтэн дэлгэцээр нээгдэнэ */
  const [reading, setReading] = useState(false);
  const [answers, setAnswers] = useState<Record<string, Record<number, string>>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [assigning, setAssigning] = useState(false);
  const [needNote, setNeedNote] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bulk, setBulk] = useState<"approve" | "reject" | null>(null);
  const [last, setLast] = useState<{ ids: string[]; action: ReviewAction; text: string } | null>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const docRef = useRef<HTMLDivElement>(null);

  const nameOf = (id: string) => agents.find((a) => a.id === id)?.name ?? id;
  const list = useMemo(() => sortQueue(pending.filter((l) => filter === "all" || l.agent === filter)), [pending, filter]);
  const at = Math.max(0, list.findIndex((l) => l.id === openId));
  const cur: OfficeLog | undefined = list[at];
  const blank = !!cur && (cur.body ?? "").trim().length < 20;

  useEffect(() => {
    setAssigning(false);
    setNeedNote(false);
    setCopied(false);
    docRef.current?.scrollTo(0, 0);
  }, [cur?.id]);
  // Утсан дээр баримт нээлттэй үед ард нь гүйлгэхгүй
  useEffect(() => {
    if (!reading || !window.matchMedia("(max-width: 1023px)").matches) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [reading]);
  // Шүүлтэнд юу ч үлдээгүй бол бүгд рүү
  useEffect(() => {
    if (!list.length && pending.length) setFilter("all");
  }, [list.length, pending.length, setFilter]);
  useEffect(() => setBulk(null), [filter]);

  const decide = useCallback(
    async (action: ReviewAction, preset?: string, assigneeId?: string) => {
      if (!cur || busy) return;
      const note = [blankNotes(cur.body ?? "", answers[cur.id] ?? {}), (notes[cur.id] ?? "").trim(), preset].filter(Boolean).join("\n");
      if (action === "revise" && !note) {
        setNeedNote(true);
        noteRef.current?.focus();
        return;
      }
      const next = list[at + 1] ?? list[at - 1];
      const id = cur.id;
      setBusy(true);
      setOpenId(next?.id ?? null);
      const ok = await onDecide([id], action, note || undefined, assigneeId);
      setBusy(false);
      if (ok) setLast({ ids: [id], action, text: splitTitle(cur.title).title });
      else setOpenId(id);
      if (ok && !next) setReading(false);
    },
    [cur, busy, answers, notes, list, at, onDecide],
  );

  async function decideAll(action: "approve" | "reject") {
    const ids = list.filter((l) => action === "reject" || (l.body ?? "").trim().length >= 20).map((l) => l.id);
    setBulk(null);
    if (!ids.length || busy) return;
    setBusy(true);
    const ok = await onDecide(ids, action, action === "reject" ? "Хэрэггүй болсон" : undefined);
    setBusy(false);
    if (ok) setLast({ ids, action, text: `${ids.length} ноорог` });
  }
  async function undo() {
    if (!last || busy) return;
    setBusy(true);
    const ok = await onUndo(last.ids);
    setBusy(false);
    if (ok) setOpenId(last.ids[0]);
    setLast(null);
  }
  async function copy() {
    if (!cur) return;
    try {
      await navigator.clipboard.writeText(fillBlanks(cur.body ?? "", answers[cur.id] ?? {}));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  // ↑ ↓ сэлгэх, ⌘/Ctrl + Enter зөвшөөрөх
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !blank) {
        e.preventDefault();
        void decide("approve");
        return;
      }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "")) return;
      const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (!step || !list[at + step]) return;
      e.preventDefault();
      setOpenId(list[at + step].id);
      document.getElementById(`q-${list[at + step].id}`)?.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [list, at, blank, decide]);

  const lastLine = last && (
    <div className="flex items-center gap-2 text-[13px] text-zinc-500" role="status">
      <Check size={14} className="shrink-0 text-emerald-600" />
      <span className="min-w-0 truncate">
        {DONE_LABEL[last.action]}: {last.text}
      </span>
      {last.action !== "task" && (
        <button onClick={undo} disabled={busy} className="shrink-0 cursor-pointer font-medium text-zinc-900 underline-offset-2 hover:underline">
          Буцаах
        </button>
      )}
    </div>
  );

  const decidedList = decided.length > 0 && (
    <details className="group border-t border-line">
      <summary className="cursor-pointer list-none px-5 py-4 text-[13px] font-medium text-zinc-500 hover:text-zinc-900">Сүүлд шийдсэн · {decided.length}</summary>
      <ul className="pb-2">
        {decided.map((l) => (
          <li key={l.id}>
            <button onClick={() => onView(l)} className={cn(rowBtn, "px-5 py-2.5")}>
              <span className="line-clamp-1 text-sm">{splitTitle(l.title).title}</span>
              <span className="text-[13px] text-zinc-500">
                {nameOf(l.agent)} · {l.task_id ? "Хүнд өгсөн" : STATUS[l.status ?? ""]} · {relativeTime(l.reviewed_at ?? l.updated_at)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );

  if (!pending.length) {
    return (
      <Card className="overflow-hidden">
        <div className="flex flex-col items-center px-6 py-24 text-center">
          <p className="text-2xl font-semibold tracking-tight">Бүгдийг шийдсэн</p>
          <p className="mt-1.5 text-[15px] text-zinc-500">Агентууд шинэ ноорог бэлдэхэд энд гарна.</p>
          {lastLine && <div className="mt-6 max-w-full">{lastLine}</div>}
        </div>
        {decidedList}
      </Card>
    );
  }

  let group = "";
  const title = cur && splitTitle(cur.title);
  const link = safeLink(cur?.link);
  const blanks = cur ? [...(cur.body ?? "").matchAll(BLANK)].length : 0;

  return (
    <Card className={cn("overflow-hidden lg:grid lg:h-[calc(100dvh-7.5rem)] lg:min-h-[560px] lg:grid-cols-[340px_minmax(0,1fr)]", reading && "max-lg:![backdrop-filter:none]")}>
      {/* Дараалал */}
      <div className="scroll-thin min-h-0 lg:overflow-y-auto lg:border-r lg:border-line">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-1">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Хэний ноорог" className="-ml-1 cursor-pointer rounded-lg bg-transparent py-1 pr-1 text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand-300">
            <option value="all">Бүгд · {pending.length}</option>
            {agents
              .map((a) => ({ a, n: pending.filter((l) => l.agent === a.id).length }))
              .filter((x) => x.n)
              .map(({ a, n }) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {n}
                </option>
              ))}
          </select>
          {!bulk && (
            <button onClick={() => setBulk("approve")} className="cursor-pointer text-[13px] font-medium text-zinc-500 hover:text-zinc-900">
              Нэг дор шийдэх
            </button>
          )}
        </div>
        {bulk && (
          <div className="mx-3 mt-2 rounded-2xl bg-zinc-100 p-3">
            <p className="text-sm">{filter === "all" ? `Бүх ${list.length} ноорогийг` : `${nameOf(filter)}: ${list.length} ноорогийг`} уншилгүй шийдэх үү?</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Button size="sm" variant="primary" disabled={busy} onClick={() => decideAll("approve")}>
                Зөвшөөрөх
              </Button>
              <Button size="sm" disabled={busy} onClick={() => decideAll("reject")}>
                Хаах
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setBulk(null)}>
                Болих
              </Button>
            </div>
          </div>
        )}
        {lastLine && <div className="px-5 pt-3 lg:hidden">{lastLine}</div>}
        <ul className="pb-3">
          {list.map((l) => {
            const g = dueGroup(l);
            const head = g !== group;
            group = g;
            const t = splitTitle(l.title);
            const on = l.id === cur?.id;
            return (
              <li key={l.id} id={`q-${l.id}`}>
                {head && <div className={cn("px-5 pt-5 pb-1.5 text-[13px] font-medium", g === "today" ? "text-red-600" : "text-zinc-500")}>{GROUP_LABEL[g]}</div>}
                <button
                  onClick={() => (setOpenId(l.id), setReading(true))}
                  aria-current={on || undefined}
                  className={cn(rowBtn, "px-5 py-3 lg:mx-2 lg:w-[calc(100%-1rem)] lg:rounded-xl lg:px-3 lg:py-2.5", on && "lg:bg-zinc-100")}
                >
                  <span className="line-clamp-2 text-[15px] leading-snug font-medium">{noBreak(t.title)}</span>
                  <span className="mt-0.5 block text-[13px] text-zinc-500">
                    {nameOf(l.agent)}
                    {t.type && ` · ${t.type}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {decidedList}
      </div>

      {/* Баримт ба шийдвэр */}
      {cur && title && (
        <div className={cn("min-h-0 flex-col bg-surface-solid lg:static lg:z-auto lg:flex lg:bg-transparent", reading ? "fixed inset-0 z-50 flex" : "hidden")}>
          <div className="flex items-center justify-between border-b border-line px-2 py-2 lg:hidden">
            <button onClick={() => setReading(false)} className="flex h-10 cursor-pointer items-center gap-0.5 px-2 text-[15px] font-medium">
              <ChevronLeft size={20} /> Жагсаалт
            </button>
            <span className="tabular px-3 text-[13px] text-zinc-500">
              {at + 1} / {list.length}
            </span>
          </div>

          <div ref={docRef} className="scroll-thin min-h-0 flex-1 overflow-y-auto">
            <article className="mx-auto max-w-[70ch] px-5 text-[15px] pt-6 pb-10 sm:px-8 lg:pt-8">
              {lastLine && <div className="mb-6">{lastLine}</div>}
              <div className="flex items-center justify-between gap-3 text-[13px] text-zinc-500">
                <span>
                  {nameOf(cur.agent)}
                  {title.type && ` · ${title.type}`} · {relativeTime(cur.updated_at)}
                </span>
                {!blank && (
                  <button onClick={copy} className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 font-medium hover:text-zinc-900">
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Хуулсан" : "Хуулах"}
                  </button>
                )}
              </div>
              <h2 className="mt-2 text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-[28px]">{noBreak(title.title)}</h2>
              {isPosterLink(link) && (
                <a href={link!} target="_blank" rel="noreferrer" className="mt-6 block w-fit">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={link!} alt="Бэлэн постер" className="max-h-[420px] rounded-2xl border border-line" />
                </a>
              )}
              {link && !isPosterLink(link) && (
                <a href={link} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700">
                  <ExternalLink size={14} /> Холбоос нээх
                </a>
              )}
              {blank ? (
                <p className="mt-6 text-[15px] leading-relaxed text-zinc-600">Энэ ноорогийн текст ирээгүй байна. {nameOf(cur.agent)} дахин бичиж болно.</p>
              ) : (
                <>
                  {blanks > 0 && <p className="mt-3 text-[13px] text-amber-700">Шар талбарт хариултаа шууд бичиж болно. Агентад очно.</p>}
                  <DocText className="mt-6" text={cur.body ?? ""} answers={answers[cur.id]} onAnswer={(i, v) => setAnswers((s) => ({ ...s, [cur.id]: { ...s[cur.id], [i]: v } }))} />
                </>
              )}
            </article>
          </div>

          <div className="border-t border-line bg-surface-solid px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-0">
            <div className="mx-auto max-w-[70ch] text-[15px] sm:px-8">
              {blank ? null : assigning ? (
                <div className="mb-3 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-sm text-zinc-500">Хэнд өгөх вэ?</span>
                  {people.map((p) => (
                    <Button key={p.id} size="sm" disabled={busy} onClick={() => decide("task", undefined, p.id)}>
                      {p.name}
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onClick={() => setAssigning(false)}>
                    Болих
                  </Button>
                </div>
              ) : (
                <textarea
                  ref={noteRef}
                  rows={1}
                  value={notes[cur.id] ?? ""}
                  onChange={(e) => (setNotes((s) => ({ ...s, [cur.id]: e.target.value })), setNeedNote(false))}
                  placeholder={needNote ? "Юуг өөрчлөхийг бичээд «Засуулах» дарна уу" : "Санал бичих (заавал биш)"}
                  aria-label="Санал"
                  className={cn("mb-2.5 field-sizing-content max-h-32 w-full resize-none bg-transparent py-1.5 text-[15px] outline-none placeholder:text-zinc-500", needNote && "placeholder:text-red-600")}
                />
              )}
              <div className="flex flex-wrap items-center gap-2">
                {blank ? (
                  <Button variant="primary" className="h-11 flex-1 sm:flex-none sm:px-7" disabled={busy} onClick={() => decide("revise", "Текст хоосон ирсэн. Бүтнээр нь дахин бич.")}>
                    Дахин бичүүлэх
                  </Button>
                ) : (
                  <>
                    <Button variant="primary" className="h-11 flex-1 sm:flex-none sm:px-7" disabled={busy} onClick={() => decide("approve")} title="⌘ + Enter">
                      {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Зөвшөөрөх
                    </Button>
                    <Button className="h-11 flex-1 sm:flex-none sm:px-5" disabled={busy} onClick={() => decide("revise")}>
                      Засуулах
                    </Button>
                  </>
                )}
                <Button variant="ghost" className="h-11 !px-3" disabled={busy} onClick={() => decide("reject")}>
                  Хэрэггүй
                </Button>
                {!blank && (
                  <Button variant="ghost" className="h-11 !px-3" disabled={busy} onClick={() => setAssigning((v) => !v)} aria-expanded={assigning}>
                    Хүнд өгөх
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
