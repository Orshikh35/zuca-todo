"use client";

import { Bot, Check, ExternalLink, Inbox, Loader2, Plus, RotateCcw, Send, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CardTitle, Tile } from "@/components/bento";
import { BarList, ColumnChart, SERIES } from "@/components/charts";
import { Office3D } from "@/components/office/office-3d";
import { OpsReports } from "@/components/office/ops-reports";
import { ReviewQueue, type ReviewAction } from "@/components/office/review-queue";
import { Button, Card, Drawer, Empty, PageHeader, Segmented, Select } from "@/components/ui";
import { useStore } from "@/lib/data/store";
import { OFFICE_TEAMS, PENDING_LIMIT, safeLink, type OfficeAgentRow, type OfficeLog, type OfficeSnapshot, type OfficeTask } from "@/lib/office/team";
import { isAdmin } from "@/lib/permissions";
import { cn, relativeTime } from "@/lib/utils";

type Tab = "office" | "review" | "tasks" | "analysis" | "reports" | "ops";

const KIND_LABEL = { review: "Ноорог", report: "Тайлан", note: "Тэмдэглэл" } as const;
const STATUS_LABEL = { pending: "Хүлээгдэж буй", approved: "Зөвшөөрсөн", rejected: "Татгалзсан", expired: "Хугацаа дууссан" } as const;
const LEVEL_CLS = {
  alert: "bg-red-500",
  warn: "bg-amber-400",
  info: "bg-sky-400",
} as const;

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init && { ...init, headers: { "Content-Type": "application/json" } });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error || `Алдаа (${res.status})`);
  return json;
}

function Dot({ hex, pulse }: { hex: string; pulse?: boolean }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", pulse && "animate-pulse")} style={{ background: hex }} />;
}

export default function OfficePage() {
  const { me, mode, refresh, toast } = useStore();
  const [state, setState] = useState<OfficeSnapshot | null>(null);
  const [tab, setTab] = useState<Tab>("office");
  const [selected, setSelected] = useState<string | null>("bold");
  const [filter, setFilter] = useState("all");
  const [viewing, setViewing] = useState<OfficeLog | null>(null);
  const [draft, setDraft] = useState({ agent: "bold", title: "", detail: "" });
  const [saving, setSaving] = useState(false);
  const admin = isAdmin(me);

  const load = useCallback(async () => {
    try {
      setState(await call<OfficeSnapshot>("/api/office/state"));
    } catch (e) {
      setState((s) => ({ ...(s ?? { agents: [], pending: [], recent: [], tasks: [], analysis: null, analysisAt: null, decided7d: 0 }), error: e instanceof Error ? e.message : "Алдаа" }));
    }
  }, []);
  useEffect(() => {
    if (mode !== "supabase" || !admin) return;
    void load();
    // Агентууд ажиллах үед төлөв өөрчлөгдөнө — хуудас нээлттэй үед минут тутам шинэчилнэ
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 60_000);
    return () => clearInterval(t);
  }, [mode, admin, load]);

  const agents = useMemo(() => state?.agents ?? [], [state]);
  const pending = useMemo(() => state?.pending ?? [], [state]);
  const tasks = useMemo(() => state?.tasks ?? [], [state]);
  const agentOf = useCallback((id: string) => agents.find((a) => a.id === id), [agents]);
  const pendingBy = useMemo(() => {
    const m: Record<string, number> = {};
    pending.forEach((l) => (m[l.agent] = (m[l.agent] ?? 0) + 1));
    return m;
  }, [pending]);

  async function decide(ids: string[], action: ReviewAction, feedback?: string) {
    try {
      const r = await call<{ decided: string[]; task: unknown }>("/api/office/review", { method: "POST", body: JSON.stringify({ ids, action, feedback }) });
      const done = new Set(r.decided);
      setState((s) => (s ? { ...s, pending: s.pending.filter((l) => !done.has(l.id)), decided7d: s.decided7d + done.size } : s));
      toast(action === "task" ? "Ажил үүслээ" : action === "reject" ? `${done.size} ноорог татгалзлаа` : `${done.size} ноорог зөвшөөрлөө`);
      if (action === "task") void refresh().catch(() => {});
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
      void load();
    }
  }

  async function addTask(agent: string, title: string, detail = "") {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const r = await call<{ task: OfficeTask }>("/api/office/tasks", { method: "POST", body: JSON.stringify({ agent, title, detail }) });
      setState((s) => (s ? { ...s, tasks: [r.task, ...s.tasks] } : s));
      setDraft((d) => ({ ...d, title: "", detail: "" }));
      toast(`${agentOf(agent)?.name ?? agent}-д даалгавар өглөө`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
    } finally {
      setSaving(false);
    }
  }
  async function setTask(t: OfficeTask, status: OfficeTask["status"]) {
    try {
      const r = await call<{ task: OfficeTask }>("/api/office/tasks", { method: "PATCH", body: JSON.stringify({ id: t.id, status }) });
      setState((s) => (s ? { ...s, tasks: s.tasks.map((x) => (x.id === t.id ? r.task : x)) } : s));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
    }
  }
  async function dropTask(t: OfficeTask) {
    try {
      await call(`/api/office/tasks?id=${encodeURIComponent(t.id)}`, { method: "DELETE" });
      setState((s) => (s ? { ...s, tasks: s.tasks.filter((x) => x.id !== t.id) } : s));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
    }
  }
  async function view(l: OfficeLog) {
    setViewing(l);
    if (l.body !== undefined) return;
    try {
      const r = await call<{ log: OfficeLog }>(`/api/office/log?id=${encodeURIComponent(l.id)}`);
      setViewing((v) => (v?.id === l.id ? r.log : v));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
    }
  }

  if (!admin) {
    return (
      <Card className="p-6">
        <Empty icon={<Bot size={28} />} title="Агентын оффис зөвхөн админд харагдана" />
      </Card>
    );
  }
  if (mode !== "supabase") {
    return (
      <Card className="p-6">
        <Empty icon={<Bot size={28} />} title="Агентын оффис Supabase холбогдсон үед ажиллана" hint="Demo горимд агентууд ажиллахгүй" />
      </Card>
    );
  }

  const working = agents.filter((a) => a.status === "working");
  const urgent = pending.filter((l) => l.urgent).length;
  const openTasks = tasks.filter((t) => t.status !== "done");
  const sel = selected ? agentOf(selected) : undefined;
  const an = state?.analysis;

  const logRow = (l: OfficeLog) => {
    const a = agentOf(l.agent);
    return (
      <li key={l.id}>
        <button onClick={() => view(l)} className="flex w-full cursor-pointer items-start gap-3 rounded-2xl p-3 text-left transition hover:bg-zinc-100/60">
          <span className="mt-1.5">
            <Dot hex={a?.hex ?? "#a1a1aa"} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{l.title}</span>
            <span className="block truncate text-xs text-zinc-500">
              {a?.name ?? l.agent} · {KIND_LABEL[l.kind]}
              {l.status && l.status !== "pending" ? ` · ${STATUS_LABEL[l.status]}` : ""} · {relativeTime(l.created_at)}
            </span>
          </span>
        </button>
      </li>
    );
  };

  const taskRow = (t: OfficeTask, showAgent = true) => {
    const a = agentOf(t.agent);
    const link = safeLink(t.link);
    return (
      <li key={t.id} className="rounded-2xl border border-line p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className={cn("text-sm font-medium", t.status === "done" && "text-zinc-500 line-through")}>{t.title}</div>
            {t.detail && <p className="mt-0.5 line-clamp-3 text-xs whitespace-pre-wrap text-zinc-500">{t.detail}</p>}
            {t.result && <p className="mt-1 text-xs whitespace-pre-wrap text-zinc-600">→ {t.result}</p>}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-500">
              {showAgent && (
                <span className="inline-flex items-center gap-1">
                  <Dot hex={a?.hex ?? "#a1a1aa"} /> {a?.name ?? t.agent}
                </span>
              )}
              <span className={cn("rounded-full px-1.5 py-0.5", t.by === "orshikh" ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-zinc-100 text-zinc-600")}>
                {t.by === "orshikh" ? "Таны өгсөн" : "Агент хоорондын"}
              </span>
              <span>{relativeTime(t.done_at ?? t.created_at)}</span>
              {link && (
                <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 hover:text-zinc-900">
                  <ExternalLink size={11} /> үр дүн
                </a>
              )}
            </div>
          </div>
          {t.status === "done" ? (
            <button onClick={() => setTask(t, "todo")} title="Дахин нээх" className="cursor-pointer rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800">
              <RotateCcw size={15} />
            </button>
          ) : (
            <>
              <button onClick={() => setTask(t, "done")} title="Дууссан гэж тэмдэглэх" className="cursor-pointer rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800">
                <Check size={15} />
              </button>
              {t.status === "todo" && (
                <button onClick={() => dropTask(t)} title="Цуцлах" className="cursor-pointer rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-red-600">
                  <Trash2 size={15} />
                </button>
              )}
            </>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Агентын оффис"
        subtitle="12 AI агент ZUCA-гийн ажлыг бэлдэнэ. Гадагш юу ч өөрөө явуулахгүй — ноорог бүр таны шийдвэрийг хүлээнэ."
        actions={
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { id: "office", label: "Оффис" },
              { id: "review", label: pending.length ? `Хянах · ${pending.length}` : "Хянах" },
              { id: "tasks", label: "Даалгавар" },
              { id: "analysis", label: "Анализ" },
              { id: "reports", label: "Тайлан" },
              { id: "ops", label: "Ops шинжилгээ" },
            ]}
          />
        }
      />

      {!state && tab !== "ops" && (
        <Card className="grid place-items-center p-10 text-zinc-400">
          <Loader2 className="animate-spin" />
        </Card>
      )}
      {state?.needsSchema && tab !== "ops" && (
        <Card className="p-5 text-sm">
          <b>Supabase схем шинэчлэх шаардлагатай.</b> SQL Editor дээр <code>supabase/migrations/v12-agent-office.sql</code>-ийг ажиллуулна уу.
        </Card>
      )}
      {state?.error && tab !== "ops" && <Card className="p-5 text-sm text-red-600">{state.error}</Card>}

      {state && !state.needsSchema && tab === "office" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile
              title="Хянах ноорог"
              value={pending.length}
              caption={urgent ? `${urgent} яаралтай` : "Яаралтай зүйлгүй"}
              chip={urgent ? { text: "Яаралтай", tone: "bad" } : null}
              icon={<Inbox size={16} />}
              onClick={() => (setFilter("all"), setTab("review"))}
            />
            <Tile title="Ажиллаж буй" value={`${working.length}/${agents.length}`} caption={working.map((a) => a.name).join(", ") || "Одоо бүгд амарч байна"} />
            <Tile title="Нээлттэй даалгавар" value={openTasks.length} caption={`${openTasks.filter((t) => t.by === "orshikh").length} нь таны өгсөн`} onClick={() => setTab("tasks")} />
            <Tile title="7 хоногт шийдсэн" value={state.decided7d} caption="Таны шийдвэрээс агентууд суралцана" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Office3D agents={agents} pendingBy={pendingBy} selected={selected} onSelect={setSelected} className="h-[300px] sm:h-[520px]" />

            <Card className="p-5">
              {!sel ? (
                <Empty icon={<Bot size={28} />} title="Агент сонгоно уу" hint="3D оффис дээрх хүн эсвэл нэр дээр дарна" />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: sel.hex }}>
                      {sel.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-medium tracking-tight">{sel.name}</h2>
                      <p className="text-xs text-zinc-500">
                        {sel.role} · {sel.team}
                      </p>
                    </div>
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", sel.status === "working" ? "bg-brand-50 text-brand-700" : "bg-zinc-100 text-zinc-600")}>
                      <Dot hex={sel.status === "working" ? sel.hex : "#a1a1aa"} pulse={sel.status === "working"} />
                      {sel.status === "working" ? "Ажиллаж байна" : "Амарч байна"}
                    </span>
                  </div>
                  {sel.status === "working" && sel.current && <p className="rounded-2xl bg-brand-50 p-3 text-sm text-brand-800">{sel.current}</p>}
                  <p className="text-sm leading-relaxed text-zinc-700">{sel.summary || "Одоогоор тайлан бичээгүй."}</p>
                  <p className="text-xs text-zinc-500">
                    Хуваарь: {sel.schedule || "—"} · Сүүлд: {sel.last_run ? relativeTime(sel.last_run) : "ажиллаагүй"}
                  </p>

                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = e.currentTarget;
                      const input = f.elements.namedItem("t") as HTMLInputElement;
                      void addTask(sel.id, input.value).then(() => (input.value = ""));
                    }}
                  >
                    <input name="t" placeholder={`${sel.name}-д даалгавар өгөх…`} className="field h-10 min-w-0 flex-1 rounded-full" />
                    <Button variant="primary" disabled={saving} aria-label="Даалгавар өгөх">
                      {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                    </Button>
                  </form>

                  {(pendingBy[sel.id] ?? 0) > 0 && (
                    <button onClick={() => (setFilter(sel.id), setTab("review"))} className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-surface-solid p-3 text-left text-sm shadow-sm">
                      <span>
                        <b className="font-medium">{pendingBy[sel.id]}</b> ноорог таныг хүлээж байна
                        {pendingBy[sel.id] >= PENDING_LIMIT && <span className="ml-1 text-xs text-amber-600">· дүүрсэн, шинийг нэмэхгүй</span>}
                      </span>
                      <span className="text-xs font-medium text-zinc-500">Хянах →</span>
                    </button>
                  )}

                  {tasks.some((t) => t.agent === sel.id && t.status !== "done") && (
                    <div>
                      <h3 className="mb-1.5 text-sm font-medium">Даалгавар</h3>
                      <ul className="space-y-2">{tasks.filter((t) => t.agent === sel.id && t.status !== "done").map((t) => taskRow(t, false))}</ul>
                    </div>
                  )}

                  <div>
                    <h3 className="mb-0.5 text-sm font-medium">Сүүлийн ажил</h3>
                    {state.recent.some((l) => l.agent === sel.id) ? (
                      <ul className="-mx-3">{state.recent.filter((l) => l.agent === sel.id).slice(0, 5).map(logRow)}</ul>
                    ) : (
                      <p className="text-xs text-zinc-400">Одоогоор алга</p>
                    )}
                  </div>
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      {state && !state.needsSchema && tab === "review" && <ReviewQueue pending={pending} agents={agents} filter={filter} setFilter={setFilter} onDecide={decide} />}

      {state && !state.needsSchema && tab === "tasks" && (
        <div className="space-y-5">
          <Card className="p-5">
            <CardTitle title="Агентад даалгавар өгөх" sub="Агент дараагийн ажиллагаандаа таны даалгаврыг хамгийн түрүүнд хийнэ" />
            <form
              className="mt-3 grid gap-2 sm:grid-cols-[200px_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                void addTask(draft.agent, draft.title, draft.detail);
              }}
            >
              <Select value={draft.agent} onChange={(e) => setDraft((d) => ({ ...d, agent: e.target.value }))}>
                {OFFICE_TEAMS.map((team) => (
                  <optgroup key={team} label={team}>
                    {agents.filter((a) => a.team === team).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} · {a.role}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
              <input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="Юу хийх вэ?" className="field" />
              <Button variant="primary" disabled={saving || !draft.title.trim()}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Өгөх
              </Button>
              <textarea
                value={draft.detail}
                onChange={(e) => setDraft((d) => ({ ...d, detail: e.target.value }))}
                placeholder="Дэлгэрэнгүй, хязгаарлалт, хэзээ гэхэд (заавал биш)"
                rows={2}
                className="field sm:col-span-3"
              />
            </form>
          </Card>
          <div className="grid gap-5 lg:grid-cols-3">
            {(
              [
                ["todo", "Хүлээгдэж буй"],
                ["doing", "Хийж байна"],
                ["done", "Дууссан (7 хоног)"],
              ] as const
            ).map(([st, label]) => {
              const list = tasks.filter((t) => t.status === st).sort((a, b) => Number(b.by === "orshikh") - Number(a.by === "orshikh"));
              return (
                <Card key={st} className="p-5">
                  <CardTitle title={label} count={list.length} />
                  {list.length ? <ul className="mt-3 space-y-2">{list.map((t) => taskRow(t))}</ul> : <p className="mt-3 text-sm text-zinc-400">Алга</p>}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {state && !state.needsSchema && tab === "analysis" && (
        <div className="space-y-5">
          {!an ? (
            <Card className="p-6">
              <Empty icon={<Bot size={28} />} title="Анализ хараахан алга" hint="Ганаа 2 цаг тутам zuca.mn, захиалга, ажлын тоог шинэчилнэ" />
            </Card>
          ) : (
            <>
              <Card className="p-5">
                <CardTitle title={an.headline || "Анализ"} sub={`Ганаа · ${state.analysisAt ? relativeTime(state.analysisAt) : ""} · 2 цаг тутам`} />
              </Card>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Tile title="zuca.mn сешн" value={an.kpis?.gaAvg7 ?? "—"} caption="7 хоногийн өдрийн дундаж" />
                <Tile title="Өвлийн захиалга" value={an.kpis?.winterBooked ?? "—"} caption={`${an.kpis?.winterSeats ?? "—"} суудал · ${an.kpis?.winterShifts ?? "—"} ээлж (зөвхөн ZUCA-аар)`} />
                <Tile title="Ops нээлттэй ажил" value={an.kpis?.opsOpen ?? "—"} caption={`${an.kpis?.opsOverdue ?? 0} хугацаа хэтэрсэн`} chip={an.kpis?.opsOverdue ? { text: "Хэтэрсэн", tone: "warn" } : null} />
                <Tile title="Хянах ноорог" value={pending.length} caption={`7 хоногт ${state.decided7d} шийдсэн`} onClick={() => setTab("review")} />
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                <Card className="p-5">
                  <CardTitle title="zuca.mn хандалт" sub="Сүүлийн 14 хоног (Google Analytics)" />
                  <div className="mt-4">
                    {an.gaDaily?.length ? (
                      <ColumnChart
                        buckets={an.gaDaily.map((d) => ({ label: d.d.slice(8), full: d.d, values: [d.s, d.u] }))}
                        series={[
                          { name: "Сешн", color: SERIES[0] },
                          { name: "Хэрэглэгч", color: SERIES[1] },
                        ]}
                      />
                    ) : (
                      <p className="py-6 text-center text-sm text-zinc-400">Өгөгдөл алга</p>
                    )}
                  </div>
                </Card>
                <Card className="p-5">
                  <CardTitle title="Анхаарах зүйлс" count={an.insights?.length ?? 0} />
                  <ul className="mt-3 space-y-3">
                    {(an.insights ?? []).map((x, i) => (
                      <li key={i} className="flex gap-3">
                        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", LEVEL_CLS[x.level] ?? LEVEL_CLS.info)} />
                        <span className="min-w-0 text-sm">
                          <b className="font-medium">{x.title}</b>
                          {x.detail && <span className="block text-zinc-600">{x.detail}</span>}
                          {x.action && (
                            <span className="mt-0.5 block text-xs text-zinc-500">
                              → {x.action}
                              {x.owner && agentOf(x.owner) ? ` (${agentOf(x.owner)!.name})` : ""}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                    {!an.insights?.length && <li className="text-sm text-zinc-400">Онцгой зүйлгүй</li>}
                  </ul>
                </Card>
              </div>
            </>
          )}
          <Card className="p-5">
            <CardTitle title="Агент бүрийн хүлээгдэж буй ноорог" sub={`Дээд хязгаар ${PENDING_LIMIT}. Дүүрсэн агент шинэ ноорог нэмэхгүй — шийдвэр хүлээнэ`} />
            <div className="mt-4">
              <BarList rows={agents.filter((a) => pendingBy[a.id]).map((a) => ({ label: `${a.name} · ${a.role}`, value: pendingBy[a.id], color: a.hex }))} empty="Хүлээгдэж буй ноорог алга" />
            </div>
          </Card>
        </div>
      )}

      {state && !state.needsSchema && tab === "reports" && (
        <Card className="p-3">
          {state.recent.length ? <ul>{state.recent.map(logRow)}</ul> : <Empty icon={<Bot size={28} />} title="Тайлан алга" hint="Агентууд ажилласны дараа тайлан, тэмдэглэл энд гарна" />}
        </Card>
      )}

      {tab === "ops" && <OpsReports />}

      <Drawer
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? ""}
        subtitle={
          viewing && (
            <>
              {agentOf(viewing.agent)?.name ?? viewing.agent} · {KIND_LABEL[viewing.kind]}
              {viewing.status ? ` · ${STATUS_LABEL[viewing.status]}` : ""} · {relativeTime(viewing.created_at)}
            </>
          )
        }
      >
        {viewing?.body === undefined ? (
          <div className="grid place-items-center py-10 text-zinc-400">
            <Loader2 className="animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {viewing.feedback && <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">Таны санал: {viewing.feedback}</p>}
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{viewing.body}</p>
            {safeLink(viewing.link) && (
              <a href={safeLink(viewing.link)!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
                <ExternalLink size={14} /> Холбоос нээх
              </a>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
