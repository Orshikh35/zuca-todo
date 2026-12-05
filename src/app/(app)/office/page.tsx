"use client";

import { Bot, Check, CircleAlert, ExternalLink, Info, Loader2, Play, Plus, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CardTitle, Hero, HeroChip, heroBtn } from "@/components/bento";
import { Avatar, Card, Empty, PageHeader, PriorityChip } from "@/components/ui";
import { useStore } from "@/lib/data/store";
import { OFFICE_AGENTS, type AgentReport, type OfficeProposal } from "@/lib/office/roster";
import { isAdmin } from "@/lib/permissions";
import { cn, relativeTime } from "@/lib/utils";

interface OfficeState {
  reports: AgentReport[];
  ai?: boolean;
  model?: string;
  cron?: boolean;
  serviceRole?: boolean;
  needsSchema?: boolean;
  error?: string;
}

const LEVEL = {
  risk: { icon: TriangleAlert, cls: "text-red-600 bg-red-50 dark:bg-red-500/10" },
  warn: { icon: CircleAlert, cls: "text-amber-600 bg-amber-50 dark:bg-amber-500/10" },
  info: { icon: Info, cls: "text-sky-600 bg-sky-50 dark:bg-sky-500/10" },
} as const;

/** 3D оффис (claude.ai artifact) — агентууд «амьдардаг» газар */
const OFFICE_3D = "https://claude.ai/artifact/WZS7FBVBCwEWJZhjH794kG";

export default function OfficePage() {
  const { me, mode, profileById, campById, refresh, toast } = useStore();
  const [state, setState] = useState<OfficeState | null>(null);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("bold");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/office");
      const json = (await res.json()) as OfficeState;
      if (!res.ok) throw new Error(json.error || `Алдаа (${res.status})`);
      setState(json);
    } catch (e) {
      setState({ reports: [], error: e instanceof Error ? e.message : "Алдаа" });
    }
  }, []);
  useEffect(() => {
    if (mode === "supabase") void load();
  }, [mode, load]);

  // Агент бүрийн хамгийн сүүлийн тайлан
  const latest = useMemo(() => {
    const m = new Map<string, AgentReport>();
    state?.reports.forEach((r) => {
      if (!m.has(r.agent)) m.set(r.agent, r);
    });
    return m;
  }, [state]);
  const lastRun = state?.reports[0]?.created_at;
  const openProposals = [...latest.values()].reduce((n, r) => n + r.proposals.filter((p) => (p.status ?? "open") === "open").length, 0);

  async function runNow() {
    setRunning(true);
    try {
      const res = await fetch("/api/office/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const json = (await res.json().catch(() => ({}))) as { ok?: number; failed?: { agent: string; error: string }[]; error?: string };
      if (!res.ok) throw new Error(json.error || `Алдаа (${res.status})`);
      toast(`${json.ok ?? 0} агент тайлангаа бичлээ${json.failed?.length ? `, ${json.failed.length} нь алдаатай` : ""}`, json.failed?.length ? "error" : "ok");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
    } finally {
      setRunning(false);
    }
  }

  async function decide(report: AgentReport, index: number, action: "create" | "dismiss") {
    const key = `${report.id}:${index}`;
    setBusy(key);
    try {
      const res = await fetch("/api/office/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report_id: report.id, index, action }),
      });
      const json = (await res.json().catch(() => ({}))) as { proposals?: OfficeProposal[]; error?: string };
      if (!res.ok) throw new Error(json.error || `Алдаа (${res.status})`);
      setState((s) =>
        s ? { ...s, reports: s.reports.map((r) => (r.id === report.id ? { ...r, proposals: json.proposals ?? r.proposals } : r)) } : s,
      );
      if (action === "create") {
        toast("Ажил үүслээ");
        void refresh().catch(() => {});
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
    } finally {
      setBusy(null);
    }
  }

  if (!isAdmin(me)) {
    return (
      <Card className="p-6">
        <Empty icon={<Bot size={28} />} title="AI оффис зөвхөн админд харагдана" />
      </Card>
    );
  }
  if (mode !== "supabase") {
    return (
      <Card className="p-6">
        <Empty icon={<Bot size={28} />} title="AI оффис Supabase холбогдсон үед ажиллана" hint="Demo горимд агентууд ажиллахгүй" />
      </Card>
    );
  }

  const report = latest.get(selected);
  const agent = OFFICE_AGENTS.find((a) => a.id === selected)!;

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI оффис"
        subtitle="6 агент өглөө бүр 06:00-д ZUCA Ops-ийн өгөгдлийг уншиж тайлан, ажлын санал бичнэ. Санал таныг баталсны дараа л ажил болно."
      />

      <Hero
        tone="lime"
        title="Өнөөдрийн оффис"
        value={latest.size ? `${[...latest.values()].filter((r) => r.ok).length}/${OFFICE_AGENTS.length}` : "—"}
        unit="агент тайлантай"
        chips={
          <>
            <HeroChip>{lastRun ? `Сүүлд: ${relativeTime(lastRun)}` : "Одоогоор ажиллаагүй"}</HeroChip>
            <HeroChip>Шийдээгүй санал: {openProposals}</HeroChip>
            {state?.model && <HeroChip>{state.model}</HeroChip>}
          </>
        }
        actions={
          <>
            <button className={cn(heroBtn.dark, "disabled:opacity-60")} onClick={runNow} disabled={running || !state?.ai || state?.needsSchema}>
              {running ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
              {running ? "Агентууд ажиллаж байна… (1-2 мин)" : "Одоо ажиллуулах"}
            </button>
            <a className={heroBtn.light} href={OFFICE_3D} target="_blank" rel="noreferrer">
              <ExternalLink size={15} /> 3D оффис
            </a>
          </>
        }
      />

      {state?.needsSchema && (
        <Card className="p-5 text-sm">
          <b>Supabase схем шинэчлэх шаардлагатай.</b> SQL Editor дээр <code>supabase/migrations/v11-ai-office.sql</code>-ийг ажиллуулна уу.
        </Card>
      )}
      {state && !state.ai && (
        <Card className="p-5 text-sm">
          <b>ANTHROPIC_API_KEY</b> тохируулаагүй тул агентууд ажиллахгүй. Vercel → Environment Variables-д нэмнэ үү.
        </Card>
      )}
      {state?.error && <Card className="p-5 text-sm text-red-600">{state.error}</Card>}

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Card className="p-3">
          {OFFICE_AGENTS.map((a) => {
            const r = latest.get(a.id);
            const open = r?.proposals.filter((p) => (p.status ?? "open") === "open").length ?? 0;
            return (
              <button
                key={a.id}
                onClick={() => setSelected(a.id)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left transition",
                  selected === a.id ? "bg-surface-solid shadow-sm" : "hover:bg-zinc-100/60",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: a.hex }}>
                  {a.name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{a.name}</span>
                  <span className="block truncate text-xs text-zinc-500">{a.role}</span>
                </span>
                {r && !r.ok && <TriangleAlert size={15} className="text-red-500" />}
                {open > 0 && <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[11px] text-white dark:bg-white dark:text-neutral-900">{open}</span>}
              </button>
            );
          })}
        </Card>

        <Card className="p-6">
          <CardTitle
            title={`${agent.name} · ${agent.role}`}
            sub={report ? `${report.run_date} · ${relativeTime(report.created_at)}` : agent.does}
          />
          {!report ? (
            <Empty icon={<Bot size={28} />} title="Тайлан алга" hint="«Одоо ажиллуулах» дарж эхний тайланг гаргана уу" />
          ) : !report.ok ? (
            <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10">Алдаа: {report.error}</p>
          ) : (
            <div className="mt-4 space-y-5">
              <p className="text-[15px] leading-relaxed">{report.summary}</p>

              {report.metrics.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {report.metrics.map((m, i) => (
                    <div key={i} className="rounded-2xl bg-surface-solid p-3">
                      <div className="text-xs text-zinc-500">{m.label}</div>
                      <div className="tabular mt-0.5 text-xl font-semibold">{m.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {report.findings.length > 0 && (
                <ul className="space-y-2">
                  {report.findings.map((f, i) => {
                    const L = LEVEL[f.level] ?? LEVEL.info;
                    return (
                      <li key={i} className="flex gap-3">
                        <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", L.cls)}>
                          <L.icon size={14} />
                        </span>
                        <span className="text-sm">
                          <b className="font-medium">{f.title}.</b> <span className="text-zinc-600">{f.detail}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}

              {report.proposals.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-medium">Ажлын санал</h3>
                  <div className="space-y-2">
                    {report.proposals.map((p, i) => {
                      const st = p.status ?? "open";
                      const who = p.assignee_id ? profileById.get(p.assignee_id) ?? null : null;
                      const camp = p.camp_id ? campById.get(p.camp_id) ?? null : null;
                      const key = `${report.id}:${i}`;
                      return (
                        <div key={i} className={cn("rounded-2xl border border-zinc-200/70 p-4 dark:border-white/10", st !== "open" && "opacity-60")}>
                          <div className="flex flex-wrap items-center gap-2">
                            <PriorityChip priority={p.priority} compact />
                            <span className="font-medium">{p.title}</span>
                          </div>
                          <p className="mt-1 text-sm whitespace-pre-line text-zinc-600">{p.description}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                            {who && (
                              <span className="inline-flex items-center gap-1">
                                <Avatar profile={who} size={18} /> {who.full_name}
                              </span>
                            )}
                            {camp && <span>⛺ {camp.name}</span>}
                            <span>{p.due_in_days} хоногт</span>
                          </div>
                          <div className="mt-3 flex gap-2">
                            {st === "open" ? (
                              <>
                                <button
                                  onClick={() => decide(report, i, "create")}
                                  disabled={busy === key}
                                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-neutral-900 px-3 text-xs font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
                                >
                                  {busy === key ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Ажил болгох
                                </button>
                                <button
                                  onClick={() => decide(report, i, "dismiss")}
                                  disabled={busy === key}
                                  className="glass inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-medium text-zinc-600"
                                >
                                  <X size={13} /> Алгасах
                                </button>
                              </>
                            ) : st === "created" ? (
                              <Link href="/tasks" className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
                                <Check size={13} /> Ажил болсон
                              </Link>
                            ) : (
                              <span className="text-xs text-zinc-400">Алгассан</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
