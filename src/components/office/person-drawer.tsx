"use client";

import { ArrowUp, Check, ChevronDown, Loader2, Play, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, Drawer } from "@/components/ui";
import { dayLabel, parseReport, splitTitle, ubDay } from "@/lib/office/report";
import { PENDING_LIMIT, safeLink, type OfficeAgentHistory, type OfficeAgentRow, type OfficeLog, type OfficeTask } from "@/lib/office/team";
import type { Profile, Task } from "@/lib/types";
import { cn, dueLabel } from "@/lib/utils";
import { Lead, rowBtn, Section } from "./parts";
import { humanLine, type HumanStat } from "./team-report";

const ghostIcon = "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900";

/** Нэг өдөрт хийсэн зүйлс: дуусгасан ажил, бэлдсэн ноорог */
function DidList({ done, drafts, nameOf, onView }: { done: OfficeTask[]; drafts: OfficeLog[]; nameOf: (id: string) => string; onView: (l: OfficeLog) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="space-y-1">
      {drafts.map((l) => (
        <li key={l.id}>
          <button onClick={() => onView(l)} className={cn(rowBtn, "-mx-3 flex w-[calc(100%+1.5rem)] gap-3 rounded-xl px-3 py-2")}>
            <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />
            <span className="min-w-0">
              <span className="block text-[15px] leading-snug font-medium">{splitTitle(l.title).title}</span>
              <span className="text-[13px] text-zinc-500">
                {splitTitle(l.title).type || "Ноорог"} бэлдсэн
                {l.status === "pending" ? " · зөвшөөрөл хүлээж байна" : l.task_id ? " · хүнд өгсөн" : l.status === "approved" ? " · зөвшөөрсөн" : l.status === "rejected" ? " · хаасан" : l.reviewed_at ? " · засуулсан" : " · хугацаа дууссан"}
              </span>
            </span>
          </button>
        </li>
      ))}
      {done.map((t) => (
        <li key={t.id}>
          <button onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id} className={cn(rowBtn, "-mx-3 flex w-[calc(100%+1.5rem)] gap-3 rounded-xl px-3 py-2")}>
            <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />
            <span className="min-w-0">
              <span className="block text-[15px] leading-snug font-medium">{t.title}</span>
              <span className="text-[13px] text-zinc-500">{t.from_agent ? `${nameOf(t.from_agent)} даалгасан` : "Хүн даалгасан"}</span>
              {open === t.id && t.result && <span className="mt-1.5 block text-sm leading-relaxed whitespace-pre-wrap text-zinc-700">{t.result}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Нэг агентын ажлын тайлан: юу олсон, юу хийсэн, дараа нь юу хийх, өмнөх өдрүүд */
export function AgentDrawer({
  agent,
  tasks,
  waiting,
  admin,
  busy,
  canRun,
  saving,
  meId,
  nameOf,
  onClose,
  onRun,
  onReview,
  onView,
  onAddTask,
  onSetTask,
  onDropTask,
  loadHistory,
}: {
  agent: OfficeAgentRow | undefined;
  tasks: OfficeTask[];
  waiting: number;
  admin: boolean;
  busy: boolean;
  canRun: boolean;
  saving: boolean;
  meId: string;
  nameOf: (id: string) => string;
  onClose: () => void;
  onRun: () => void;
  onReview: () => void;
  onView: (l: OfficeLog) => void;
  onAddTask: (title: string) => Promise<boolean>;
  onSetTask: (t: OfficeTask, status: OfficeTask["status"]) => void;
  onDropTask: (t: OfficeTask) => void;
  loadHistory: (id: string) => Promise<OfficeAgentHistory>;
}) {
  const [hist, setHist] = useState<OfficeAgentHistory | null>(null);
  const [failed, setFailed] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const id = agent?.id;
  const lastRun = agent?.last_run;
  useEffect(() => {
    setDay(null);
    setDraft("");
    setHist(null);
  }, [id]);
  useEffect(() => {
    if (!id) return;
    let dead = false;
    setFailed(false);
    loadHistory(id)
      .then((h) => !dead && setHist(h))
      .catch(() => !dead && setFailed(true));
    return () => {
      dead = true;
    };
  }, [id, lastRun, loadHistory]);

  const report = useMemo(() => (agent?.summary ? parseReport(agent.summary) : null), [agent]);
  const today = lastRun ? ubDay(lastRun) : "";
  const didOn = (d: string) => ({
    done: (hist?.done ?? []).filter((t) => t.done_at && ubDay(t.done_at) === d),
    drafts: (hist?.drafts ?? []).filter((l) => ubDay(l.created_at) === d),
  });
  const now = didOn(today);
  const past = (hist?.reports ?? []).map((r) => ({ r, d: ubDay(r.created_at) })).filter((x) => x.d !== today);
  const open = tasks.filter((t) => t.agent === id && t.status !== "done");

  return (
    <Drawer
      open={!!agent}
      onClose={onClose}
      title={agent?.name ?? ""}
      subtitle={agent?.role}
      footer={
        agent && (
          <form
            className="flex w-full items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void onAddTask(draft).then((ok) => ok && setDraft(""));
            }}
          >
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Даалгавар өгөх" aria-label="Даалгавар" className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-zinc-500" />
            <Button variant="primary" className="size-10 shrink-0 !px-0" disabled={saving || !draft.trim()} aria-label="Даалгавар илгээх">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={17} />}
            </Button>
          </form>
        )
      }
    >
      {agent && (
        <div className="space-y-9 pb-2">
          <div>
            <div className="mb-3 flex items-center justify-between gap-3 text-[13px] text-zinc-500">
              <span>{busy ? "Яг одоо ажиллаж байна" : lastRun ? `${dayLabel(today)} ${new Date(lastRun).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : "Ажиллаагүй"}</span>
              {admin && (
                <button onClick={onRun} disabled={!canRun} className="inline-flex cursor-pointer items-center gap-1.5 font-medium hover:text-zinc-900 disabled:pointer-events-none disabled:opacity-50">
                  {busy ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Одоо ажиллуулах
                </button>
              )}
            </div>
            {admin && agent.last_error && !busy && <p className="mb-4 rounded-2xl bg-red-50 p-3 text-sm text-red-700">Сүүлийн ажиллагаа алдаатай: {agent.last_error}</p>}
            <p className="text-[21px] leading-snug font-semibold tracking-tight">
              <Lead text={report?.headline || "Хараахан ажиллаагүй байна."} />
            </p>
            {!!report?.points.length && (
              <ul className="mt-4 space-y-2.5">
                {report.points.map((p, i) => (
                  <li key={i} className="text-[15px] leading-relaxed text-zinc-800">
                    <Lead text={p} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {admin && waiting > 0 && (
            <button onClick={onReview} className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-neutral-900 px-5 py-4 text-left text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200">
              <span>
                <span className="block text-[15px] font-semibold">{waiting} ноорог таныг хүлээж байна</span>
                {waiting >= PENDING_LIMIT && <span className="block text-[13px] opacity-70">Дараалал дүүрсэн тул шинийг бэлдэхгүй байгаа</span>}
              </span>
              <span className="shrink-0 text-sm font-medium">Үзэх</span>
            </button>
          )}

          {!hist ? (
            <div className="py-4 text-sm text-zinc-500">{failed ? "Ажлын түүхийг ачаалж чадсангүй." : <Loader2 size={18} className="animate-spin text-zinc-400" />}</div>
          ) : (
            (now.done.length > 0 || now.drafts.length > 0) && (
              <Section title={`${dayLabel(today)} хийсэн`}>
                <DidList {...now} nameOf={nameOf} onView={onView} />
              </Section>
            )
          )}

          {open.length > 0 && (
            <Section title="Хийж байгаа">
              <ul className="space-y-3">
                {open.map((t) => (
                  <li key={t.id} className="flex items-start gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] leading-snug font-medium">{t.title}</span>
                      <span className="text-[13px] text-zinc-500">
                        {t.from_agent ? `${nameOf(t.from_agent)} даалгасан` : t.created_by === meId ? "Та даалгасан" : "Хүн даалгасан"} · {t.status === "doing" ? "эхэлсэн" : "дараагийн ажиллагаанд"}
                      </span>
                    </span>
                    {(admin || t.created_by === meId) && (
                      <>
                        <button onClick={() => onSetTask(t, "done")} title="Дууссан" aria-label="Дууссан гэж тэмдэглэх" className={ghostIcon}>
                          <Check size={16} />
                        </button>
                        {t.status === "todo" && (
                          <button onClick={() => onDropTask(t)} title="Цуцлах" aria-label="Даалгавар цуцлах" className={ghostIcon}>
                            <X size={16} />
                          </button>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {agent.next.length > 0 && (
            <Section title="Дараа хийх">
              <ul className="space-y-3">
                {agent.next.map((x, i) => (
                  <li key={i}>
                    <span className="block text-[15px] leading-snug font-medium">{x.title}</span>
                    <span className="block text-[13px] leading-relaxed text-zinc-500">{x.why}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {past.length > 0 && (
            <Section title="Өмнөх өдрүүд">
              <ul className="-mx-6 border-t border-line">
                {past.map(({ r, d }) => {
                  const p = parseReport(r.body ?? "");
                  const did = didOn(d);
                  const n = did.done.length + did.drafts.length;
                  const on = day === d;
                  return (
                    <li key={r.id} className="border-b border-line">
                      <button onClick={() => setDay(on ? null : d)} aria-expanded={on} className={cn(rowBtn, "flex items-start gap-3 px-6 py-3.5")}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] text-zinc-500">
                            {dayLabel(d)}
                            {n > 0 && ` · ${n} ажил`}
                          </span>
                          <span className={cn("mt-0.5 block text-[15px] leading-snug", !on && "line-clamp-2")}>{p.headline}</span>
                        </span>
                        <ChevronDown size={17} className={cn("mt-1 shrink-0 text-zinc-400 transition", on && "rotate-180")} />
                      </button>
                      {on && (
                        <div className="space-y-4 px-6 pb-5">
                          {p.points.map((x, i) => (
                            <p key={i} className="text-sm leading-relaxed text-zinc-700">
                              {x}
                            </p>
                          ))}
                          <DidList {...did} nameOf={nameOf} onView={onView} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
        </div>
      )}
    </Drawer>
  );
}

/** Нэг ажилтны ажлын тайлан: дуусгасан, хугацаа хэтэрсэн, хийгдэж буй ажил */
export function HumanDrawer({
  stat,
  tasks,
  people,
  admin,
  agentTasks,
  nameOf,
  onClose,
  onDone,
  onAssign,
  onReopen,
}: {
  stat: HumanStat | undefined;
  /** Энэ хүний бүх ажил (ZUCA Ops) */
  tasks: Task[];
  people: Profile[];
  admin: boolean;
  /** Энэ хүний агентуудад өгсөн даалгавар */
  agentTasks: OfficeTask[];
  nameOf: (id: string) => string;
  onClose: () => void;
  onDone: (t: Task) => void;
  onAssign: (t: Task, to: string) => void;
  onReopen: (t: OfficeTask) => void;
}) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [stat?.p.id]);
  const week = Date.now() - 7 * 86400_000;
  const done = tasks.filter((t) => t.status === "done" && t.completed_at && Date.parse(t.completed_at) >= week).sort((a, b) => b.completed_at!.localeCompare(a.completed_at!));
  const open = tasks.filter((t) => t.status !== "done").sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9"));
  const office = open.filter((t) => t.tags?.includes("AI-оффис"));
  const rest = open.filter((t) => !t.tags?.includes("AI-оффис"));

  const taskRow = (t: Task, movable: boolean) => {
    const due = dueLabel(t.due_date);
    return (
      <li key={t.id} className="flex items-start gap-2">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-snug font-medium">{t.title}</span>
          <span className={cn("text-[13px]", due?.tone === "overdue" ? "text-red-600" : "text-zinc-500")}>{due?.text ?? "Хугацаагүй"}</span>
        </span>
        {admin && movable && (
          <select value={t.assignee_id ?? ""} onChange={(e) => onAssign(t, e.target.value)} aria-label="Өөр хүнд шилжүүлэх" title="Өөр хүнд шилжүүлэх" className="h-9 max-w-28 cursor-pointer rounded-full bg-transparent px-1 text-[13px] text-zinc-500 hover:text-zinc-900">
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
        )}
        <button onClick={() => onDone(t)} title="Дууссан" aria-label="Дууссан гэж тэмдэглэх" className={ghostIcon}>
          <Check size={16} />
        </button>
      </li>
    );
  };

  return (
    <Drawer open={!!stat} onClose={onClose} title={stat?.p.full_name ?? ""} subtitle={stat?.p.job_title ?? "Ажилтан"}>
      {stat && (
        <div className="space-y-9 pb-2">
          <p className="text-[21px] leading-snug font-semibold tracking-tight">
            <Lead text={humanLine(stat)} />
          </p>
          {done.length > 0 && (
            <Section title="7 хоногт дуусгасан">
              <ul className="space-y-2.5">
                {done.map((t) => (
                  <li key={t.id} className="flex gap-3">
                    <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                    <span className="text-[15px] leading-snug font-medium">{t.title}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {office.length > 0 && (
            <Section title="Агентын ноорогоос өгсөн ажил">
              <ul className="space-y-3">{office.map((t) => taskRow(t, true))}</ul>
            </Section>
          )}
          {rest.length > 0 && (
            <Section title="Нээлттэй ажил">
              <ul className="space-y-3">{(all ? rest : rest.slice(0, 6)).map((t) => taskRow(t, false))}</ul>
              {rest.length > 6 && !all && (
                <button onClick={() => setAll(true)} className="mt-4 cursor-pointer text-sm font-medium text-zinc-500 hover:text-zinc-900">
                  Бүгд ({rest.length})
                </button>
              )}
            </Section>
          )}
          {agentTasks.length > 0 && (
            <Section title="Агентуудад өгсөн даалгавар">
              <ul className="space-y-3">
                {agentTasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] leading-snug font-medium">{t.title}</span>
                      <span className="text-[13px] text-zinc-500">
                        {nameOf(t.agent)} · {t.status === "done" ? "дууссан" : t.status === "doing" ? "хийж байна" : "дараагийн ажиллагаанд хийнэ"}
                      </span>
                      {t.result && <span className="mt-1 block text-sm leading-relaxed whitespace-pre-wrap text-zinc-700">{t.result}</span>}
                      {safeLink(t.link) && (
                        <a href={safeLink(t.link)!} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-700">
                          Үр дүн нээх
                        </a>
                      )}
                    </span>
                    {t.status === "done" && (
                      <button onClick={() => onReopen(t)} title="Дахин нээх" aria-label="Дахин нээх" className={ghostIcon}>
                        <RotateCcw size={15} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <Link href="/tasks" className="inline-block text-sm font-medium text-zinc-500 hover:text-zinc-900">
            Ажлууд хуудас нээх
          </Link>
        </div>
      )}
    </Drawer>
  );
}
