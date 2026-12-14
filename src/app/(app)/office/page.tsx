"use client";

import { ArrowRight, Bot, Check, MoveRight, ExternalLink, Inbox, Loader2, Play, RotateCcw, Send, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Tile } from "@/components/bento";
import { Office3D } from "@/components/office/office-3d";
import { ReviewQueue, type ReviewAction } from "@/components/office/review-queue";
import { Button, Card, Drawer, Empty, PageHeader, Segmented, Select } from "@/components/ui";
import { useStore } from "@/lib/data/store";
import { OFFICE_TEAMS, PENDING_LIMIT, safeLink, TEAM_INFO, type OfficeAgentRow, type OfficeLog, type OfficeSnapshot, type OfficeTask } from "@/lib/office/team";
import { isAdmin } from "@/lib/permissions";
import { cn, relativeTime } from "@/lib/utils";

type Tab = "office" | "board" | "review" | "reports";

const KIND_LABEL = { review: "Ноорог", report: "Тайлан", note: "Тэмдэглэл" } as const;
const STATUS_LABEL = { pending: "Хүлээгдэж буй", approved: "Зөвшөөрсөн", rejected: "Татгалзсан", expired: "Хугацаа дууссан" } as const;
const EMPTY: OfficeSnapshot = { agents: [], pending: [], recent: [], tasks: [], ai: false, admin: false, me: "", decided7d: 0 };

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init && { ...init, headers: { "Content-Type": "application/json" } });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error || `Алдаа (${res.status})`);
  return json;
}

function Dot({ hex, pulse }: { hex: string; pulse?: boolean }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", pulse && "animate-pulse")} style={{ background: hex }} />;
}
function Face({ a, size = 36 }: { a: OfficeAgentRow; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: a.hex, width: size, height: size }}>
      {a.name.slice(0, 1)}
    </span>
  );
}
/** Хэсгийн жижиг гарчиг: «Юу олсон», «Дараа хийх» гэх мэт */
function Label({ children }: { children: React.ReactNode }) {
  return <div className="mb-1 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">{children}</div>;
}

export default function OfficePage() {
  const { me, mode, refresh, toast, tasks: opsTasks, profiles, profileById, updateTask } = useStore();
  const [state, setState] = useState<OfficeSnapshot | null>(null);
  const [tab, setTab] = useState<Tab>("office");
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [viewing, setViewing] = useState<OfficeLog | null>(null);
  const [draft, setDraft] = useState({ agent: "saraa", title: "" });
  const [saving, setSaving] = useState(false);
  /** Одоо гараар ажиллуулж буй агентууд */
  const [running, setRunning] = useState<string[]>([]);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);
  // Админ: ноорог шийднэ, агент ажиллуулна. Ажилтан: агентуудыг харна, даалгавар өгнө, өөрийн даалгаврыг хянана.
  const admin = state?.admin ?? isAdmin(me);

  const load = useCallback(async () => {
    try {
      setState(await call<OfficeSnapshot>("/api/office/state"));
    } catch (e) {
      setState((s) => ({ ...(s ?? EMPTY), error: e instanceof Error ? e.message : "Алдаа" }));
    }
  }, []);
  useEffect(() => {
    if (mode !== "supabase") return;
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 60_000);
    return () => {
      clearInterval(t);
      if (poll.current) clearInterval(poll.current);
    };
  }, [mode, load]);

  const agents = useMemo(() => state?.agents ?? [], [state]);
  const pending = useMemo(() => state?.pending ?? [], [state]);
  const tasks = useMemo(() => state?.tasks ?? [], [state]);
  const agentOf = useCallback((id: string) => agents.find((a) => a.id === id), [agents]);
  const pendingBy = useMemo(() => {
    const m: Record<string, number> = {};
    pending.forEach((l) => (m[l.agent] = (m[l.agent] ?? 0) + 1));
    return m;
  }, [pending]);

  async function run(ids: string[], what: string) {
    if (running.length) return;
    setRunning(ids);
    // Ажиллаж байх хооронд агентуудын төлөвийг ойр ойрхон шинэчилнэ
    poll.current = setInterval(() => void load(), 5000);
    try {
      const r = await call<{ ok: number; failed: { agent: string; error: string }[] }>("/api/office/run", { method: "POST", body: JSON.stringify({ agents: ids.length === agents.length ? [] : ids }) });
      toast(r.failed.length ? `${r.ok} агент дууслаа, ${r.failed.length} нь алдаатай: ${r.failed[0].error}` : `${what}: ${r.ok} агент ажлаа дуусгалаа`, r.failed.length ? "error" : "ok");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
    } finally {
      if (poll.current) clearInterval(poll.current);
      poll.current = null;
      setRunning([]);
      void load();
    }
  }

  async function decide(ids: string[], action: ReviewAction, feedback?: string, assigneeId?: string) {
    try {
      const r = await call<{ decided: string[] }>("/api/office/review", { method: "POST", body: JSON.stringify({ ids, action, feedback, assignee_id: assigneeId }) });
      const done = new Set(r.decided);
      setState((s) => (s ? { ...s, pending: s.pending.filter((l) => !done.has(l.id)), decided7d: s.decided7d + done.size } : s));
      toast(action === "task" ? `${(assigneeId && profileById.get(assigneeId)?.full_name) || "Танд"} ажил оноолоо` : action === "reject" ? `${done.size} ноорог татгалзлаа` : `${done.size} ноорог зөвшөөрлөө`);
      if (action === "task") void refresh().catch(() => {});
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
      void load();
    }
  }

  async function addTask(agent: string, title: string) {
    if (!title.trim()) return false;
    setSaving(true);
    try {
      const r = await call<{ task: OfficeTask }>("/api/office/tasks", { method: "POST", body: JSON.stringify({ agent, title }) });
      setState((s) => (s ? { ...s, tasks: [r.task, ...s.tasks] } : s));
      toast(`${agentOf(agent)?.name ?? agent}-д даалгавар өглөө. Дараагийн ажиллагаандаа хамгийн түрүүнд хийнэ.`);
      return true;
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа", "error");
      return false;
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

  if (mode !== "supabase") {
    return (
      <Card className="p-6">
        <Empty icon={<Bot size={28} />} title="Агентын оффис Supabase холбогдсон үед ажиллана" hint="Demo горимд агентууд ажиллахгүй" />
      </Card>
    );
  }

  const isRunning = (id: string) => running.includes(id) || agentOf(id)?.status === "working";
  const working = agents.filter((a) => isRunning(a.id));
  const urgent = pending.filter((l) => l.urgent).length;
  const mine = tasks.filter((t) => t.status !== "done" && t.by === "orshikh");
  const ran = agents.filter((a) => a.last_run).length;
  const canRun = admin && !!state?.ai && !running.length;
  const myTasks = tasks.filter((t) => t.created_by === state?.me);
  // Агентын ноорогоос үүсэж ажилтанд оноогдсон ZUCA Ops-ийн ажил. Ажилтан зөвхөн өөрийнхийг, админ бүгдийг хүнээр нь харна.
  const people = profiles.filter((p) => p.active && (p.access ?? "approved") === "approved");
  const assigned = opsTasks.filter((t) => t.tags?.includes("AI-оффис") && t.status !== "done" && t.assignee_id && (admin || t.assignee_id === me?.id));
  const assignedBy = people.map((p) => ({ p, list: assigned.filter((t) => t.assignee_id === p.id) })).filter((g) => g.list.length);
  // Хүмүүс агентуудтай нэг оффист сууна (3D). Нэр дээрх тоо = тэр хүнд оноосон нээлттэй ажил.
  const humans: OfficeAgentRow[] = people.map((p, i) => ({ id: `p:${p.id}`, name: p.id === me?.id ? "Би" : p.full_name.split(" ").slice(-1)[0], role: p.job_title ?? "Ажилтан", team: "Баг", hex: "#27272a", schedule: "", sort: i, status: "idle", current: "", summary: "", next: [], last_error: null, last_run: null }));
  const seatCount = { ...pendingBy, ...Object.fromEntries(people.map((p) => [`p:${p.id}`, assigned.filter((t) => t.assignee_id === p.id).length]).filter(([, n]) => n)) } as Record<string, number>;
  // Агент хоорондын ажил дамжуулалт
  const collab = tasks.filter((t) => t.by === "agent" && t.from_agent).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const links = collab.filter((t) => t.status !== "done").map((t) => ({ from: t.from_agent!, to: t.agent }));
  const pickList = [...people].sort((a, b) => Number(a.id === me?.id) - Number(b.id === me?.id)).map((p) => ({ id: p.id, name: p.id === me?.id ? "Надад" : p.full_name }));
  const open = openId ? agentOf(openId) : undefined;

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

  const taskRow = (t: OfficeTask) => {
    const link = safeLink(t.link);
    return (
      <li key={t.id} className="rounded-2xl border border-line p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className={cn("text-sm font-medium", t.status === "done" && "text-zinc-500 line-through")}>{t.title}</div>
            {t.result && <p className="mt-1 text-xs whitespace-pre-wrap text-zinc-600">→ {t.result}</p>}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-500">
              <span className={cn("rounded-full px-1.5 py-0.5", t.status === "doing" ? "bg-brand-50 text-brand-700" : "bg-zinc-100 text-zinc-600")}>
                {t.status === "todo" ? "Хүлээгдэж буй" : t.status === "doing" ? "Хийж байна" : "Дууссан"}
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

  const agentCard = (a: OfficeAgentRow) => {
    const busy = isRunning(a.id);
    const n = pendingBy[a.id] ?? 0;
    const given = tasks.filter((t) => t.agent === a.id && t.status !== "done" && t.by === "orshikh");
    return (
      <Card key={a.id} className="flex flex-col p-4">
        <button onClick={() => setOpenId(a.id)} className="flex w-full cursor-pointer items-center gap-3 text-left">
          <Face a={a} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{a.name}</span>
            <span className="block truncate text-xs text-zinc-500">{a.role}</span>
          </span>
          <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium", busy ? "bg-brand-50 text-brand-700" : "bg-zinc-100 text-zinc-500")}>
            {busy ? <Loader2 size={11} className="animate-spin" /> : <Dot hex="#a1a1aa" />}
            {busy ? "Ажиллаж байна" : a.last_run ? relativeTime(a.last_run) : "Ажиллаагүй"}
          </span>
        </button>

        {admin && a.last_error && !busy && (
          <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-red-50 p-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">
            <TriangleAlert size={13} className="mt-0.5 shrink-0" /> {a.last_error}
          </p>
        )}

        <div className="mt-3">
          <Label>Юу олсон</Label>
          <p className={cn("line-clamp-4 text-sm leading-relaxed", a.summary ? "text-zinc-700" : "text-zinc-400")}>{a.summary || "Хараахан ажиллаагүй байна."}</p>
        </div>

        {a.next.length > 0 && (
          <div className="mt-3">
            <Label>Дараа хийх</Label>
            <ul className="space-y-1">
              {a.next.map((x, i) => (
                <li key={i} className="flex gap-2 text-sm" title={x.why}>
                  <ArrowRight size={14} className="mt-0.5 shrink-0 text-zinc-400" />
                  <span className="min-w-0">{x.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {given.length > 0 && (
          <div className="mt-3">
            <Label>{admin ? "Хүний өгсөн даалгавар" : "Миний өгсөн даалгавар"}</Label>
            <ul className="space-y-1">
              {given.map((t) => (
                <li key={t.id} className="flex gap-2 text-sm">
                  <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", t.status === "doing" ? "bg-brand-500" : "bg-zinc-300")} />
                  <span className="min-w-0 truncate">{t.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-4">
          {!admin ? null : n > 0 ? (
            <button
              onClick={() => (setFilter(a.id), setTab("review"))}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-neutral-900 px-3 text-xs font-medium text-white dark:bg-white dark:text-neutral-900"
            >
              <Inbox size={13} /> {n} ноорог хянах
            </button>
          ) : (
            <span className="text-xs text-zinc-400">Хянах ноорог алга</span>
          )}
          <button onClick={() => setOpenId(a.id)} className="ml-auto cursor-pointer text-xs font-medium text-zinc-500 hover:text-zinc-900">
            Дэлгэрэнгүй
          </button>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Агентын оффис"
        subtitle={admin ? "12 AI ажилтан 3 хэлтэст хуваагдан ZUCA-гийн ажлыг бэлдэнэ. Гадагш юу ч өөрөө явуулахгүй — ноорог бүр таны шийдвэрийг хүлээнэ." : "12 AI ажилтан 3 хэлтэст хуваагдан ZUCA-гийн ажлыг бэлдэнэ. Хэн юу хийж байгааг харж, өөртөө хэрэгтэй ажлыг даалгаарай."}
        actions={
          <>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { id: "office" as Tab, label: "3D оффис" },
                { id: "board" as Tab, label: "Хэлтсүүд" },
                ...(admin
                  ? [
                      { id: "review" as Tab, label: pending.length ? `Хянах · ${pending.length}` : "Хянах" },
                      { id: "reports" as Tab, label: "Тайлан" },
                    ]
                  : []),
              ]}
            />
            {admin && (
            <Button variant="primary" disabled={!canRun} onClick={() => run(agents.map((a) => a.id), "Бүх хэлтэс")}>
              {running.length ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
              {running.length ? "Ажиллаж байна… (2-4 мин)" : "Бүгдийг ажиллуулах"}
            </Button>
            )}
          </>
        }
      />

      {!state && (
        <Card className="grid place-items-center p-10 text-zinc-400">
          <Loader2 className="animate-spin" />
        </Card>
      )}
      {state?.needsSchema && (
        <Card className="p-5 text-sm">
          <b>Supabase схем шинэчлэх шаардлагатай.</b> SQL Editor дээр <code>supabase/migrations/v12-agent-office.sql</code>-ийг ажиллуулна уу.
        </Card>
      )}
      {state && !state.needsSchema && admin && !state.ai && (
        <Card className="p-5 text-sm">
          <b>Агентууд ажиллах боломжгүй байна.</b> Vercel → Environment Variables-д <code>ANTHROPIC_API_KEY</code> болон <code>SUPABASE_SERVICE_ROLE_KEY</code>-г оруулаад дахин deploy хийнэ үү.
        </Card>
      )}
      {state?.error && <Card className="p-5 text-sm text-red-600">{state.error}</Card>}

      {/* Анхны 3D оффис (лофт, кафе, хурлын өрөө) — ZUCA Ops-ийн өгөгдлөөр. public/office-3d.html */}
      {state && !state.needsSchema && tab === "office" && (
        <iframe
          src={`/office-3d.html?theme=${typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light"}`}
          title="ZUCA агентуудын 3D оффис"
          className="block h-[calc(100dvh-12rem)] min-h-[620px] w-full rounded-[1.75rem] border border-line bg-surface"
        />
      )}

      {state && !state.needsSchema && tab === "board" && (
        <>
          {admin ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile
                title="Таныг хүлээж буй ноорог"
                value={pending.length}
                caption={urgent ? `${urgent} яаралтай` : "Яаралтай зүйлгүй"}
                chip={urgent ? { text: "Яаралтай", tone: "bad" } : null}
                icon={<Inbox size={16} />}
                onClick={() => (setFilter("all"), setTab("review"))}
              />
              <Tile title="Одоо ажиллаж буй" value={`${working.length}/${agents.length}`} caption={working.map((a) => a.name).join(", ") || (ran ? "Одоо бүгд амарч байна" : "Хараахан ажиллуулаагүй")} />
              <Tile title="Багийн өгсөн даалгавар" value={mine.length} caption={mine.length ? "Агентууд эхэлж үүнийг хийнэ" : "Доороос даалгавар өгч болно"} />
              <Tile title="7 хоногт шийдсэн" value={state.decided7d} caption="Таны шийдвэрээс агентууд суралцана" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <Tile title="Миний өгсөн даалгавар" value={myTasks.filter((t) => t.status !== "done").length} caption="Агент хийж дуусаагүй" />
              <Tile title="Дууссан" value={myTasks.filter((t) => t.status === "done").length} caption="Сүүлийн 7 хоногт" />
              <Tile className="col-span-2 lg:col-span-1" title="Одоо ажиллаж буй" value={`${working.length}/${agents.length}`} caption={working.map((a) => a.name).join(", ") || "Агентууд өглөө бүр 06:00-д ажиллана"} />
            </div>
          )}

          {(admin || assigned.length > 0) && (
            <Card className="p-4">
              <Label>{admin ? "Ажилтнуудад оноосон ажил" : "Надад оноосон ажил"}</Label>
              {!assignedBy.length && <p className="text-sm text-zinc-400">Одоогоор хэнд ч ажил оноогоогүй байна.</p>}
              <div className={cn("grid gap-3", admin && assignedBy.length > 1 && "lg:grid-cols-2 xl:grid-cols-3")}>
                {assignedBy.map(({ p, list }) => (
                  <div key={p.id} className="min-w-0">
                    {admin && (
                      <div className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                        {p.id === me?.id ? "Би" : p.full_name}
                        <span className="tabular rounded-full bg-zinc-100 px-1.5 text-[11px] leading-[18px] text-zinc-600">{list.length}</span>
                      </div>
                    )}
                    {list.length ? (
                      <ul className="space-y-2">
                        {list.map((t) => (
                          <li key={t.id} className="rounded-2xl border border-line p-3">
                            <div className="text-sm font-medium">{t.title}</div>
                            {t.description && <p className="mt-0.5 line-clamp-3 text-xs whitespace-pre-wrap text-zinc-500">{t.description}</p>}
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                              {t.due_date && <span>Хугацаа {t.due_date}</span>}
                              <Link href="/tasks" className="font-medium hover:text-zinc-900">
                                Ажлууд дээр нээх →
                              </Link>
                              <span className="ml-auto flex items-center gap-1">
                                {admin && (
                                  <select
                                    value={t.assignee_id ?? ""}
                                    onChange={(e) => void updateTask(t.id, { assignee_id: e.target.value })}
                                    className="h-7 cursor-pointer rounded-full border border-line bg-transparent px-2 text-[11px]"
                                    aria-label="Өөр хүнд шилжүүлэх"
                                  >
                                    {people.map((x) => (
                                      <option key={x.id} value={x.id}>
                                        {x.id === me?.id ? "Би" : x.full_name}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                <button onClick={() => void updateTask(t.id, { status: "done" })} className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-neutral-900 px-2.5 font-medium text-white dark:bg-white dark:text-neutral-900">
                                  <Check size={12} /> Дууссан
                                </button>
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-zinc-400">Оноосон ажил алга</p>
                    )}
                  </div>
                ))}
              </div>
              {admin && <p className="mt-3 text-xs text-zinc-400">«Хянах» хэсэгт ноорог дээр «Хүнд оноох» дарж хуваарилна. Ажилтан бүр зөвхөн өөрт оноосныг харна.</p>}
            </Card>
          )}

          <Card className="p-4">
            <form
              className="grid gap-2 sm:grid-cols-[220px_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                void addTask(draft.agent, draft.title).then((ok) => ok && setDraft((d) => ({ ...d, title: "" })));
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
              <input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="Агентад юу хийлгэх вэ? Жишээ нь: Өвлийн зуслангийн 3 пост бэлд" className="field" />
              <Button variant="primary" disabled={saving || !draft.title.trim()}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Даалгавар өгөх
              </Button>
            </form>
            {myTasks.length > 0 && (
              <div className="mt-4">
                <Label>Миний өгсөн даалгавар</Label>
                <ul className="grid gap-2 lg:grid-cols-2">
                  {myTasks.map((t) => (
                    <li key={t.id} className="flex gap-3 rounded-2xl border border-line p-3">
                      <span className="mt-1.5">
                        <Dot hex={agentOf(t.agent)?.hex ?? "#a1a1aa"} pulse={t.status === "doing"} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm font-medium", t.status === "done" && "text-zinc-500")}>{t.title}</span>
                        <span className="block text-xs text-zinc-500">
                          {agentOf(t.agent)?.name ?? t.agent} · {t.status === "todo" ? "Дараагийн ажиллагаанд хийнэ" : t.status === "doing" ? "Хийж байна" : `Дууссан · ${relativeTime(t.done_at ?? t.created_at)}`}
                        </span>
                        {t.result && <span className="mt-1 block text-xs whitespace-pre-wrap text-zinc-700">→ {t.result}</span>}
                      </span>
                      {t.status === "todo" && (
                        <button onClick={() => dropTask(t)} title="Цуцлах" className="h-fit cursor-pointer rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-red-600">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Office3D
            agents={[...humans, ...agents.map((a) => (running.includes(a.id) ? { ...a, status: "working" as const } : a))]}
            pendingBy={seatCount}
            selected={openId}
            onSelect={(id) => !id.startsWith("p:") && setOpenId(id)}
            links={links}
            className="h-[320px] sm:h-[520px]"
          />

          <Card className="p-4">
            <Label>Хамтын ажиллагаа — агентууд бие биедээ дамжуулсан ажил</Label>
            {collab.length ? (
              <ul className="grid gap-2 lg:grid-cols-2">
                {collab.slice(0, 10).map((t) => {
                  const f = agentOf(t.from_agent!);
                  const to = agentOf(t.agent);
                  return (
                    <li key={t.id} className="rounded-2xl border border-line p-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <Dot hex={f?.hex ?? "#a1a1aa"} /> {f?.name ?? t.from_agent}
                        </span>
                        <MoveRight size={14} className="text-zinc-400" />
                        <span className="inline-flex items-center gap-1.5">
                          <Dot hex={to?.hex ?? "#a1a1aa"} /> {to?.name ?? t.agent}
                        </span>
                        <span className={cn("ml-auto rounded-full px-1.5 py-0.5 text-[11px] font-normal", t.status === "done" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : t.status === "doing" ? "bg-brand-50 text-brand-700" : "bg-zinc-100 text-zinc-600")}>
                          {t.status === "todo" ? "Хүлээн авах гэж байна" : t.status === "doing" ? "Хийж байна" : "Хариу өгсөн"}
                        </span>
                      </div>
                      <div className="mt-1.5 text-sm font-medium">{t.title}</div>
                      {t.detail && <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500">{t.detail}</p>}
                      {t.result && <p className="mt-1 line-clamp-3 text-xs whitespace-pre-wrap text-zinc-700">→ {t.result}</p>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-zinc-400">Агентууд ажилласны дараа хэн хэнд юу дамжуулсан нь энд гарна. Жишээ нь: Сараа пост бичээд Энхжинд постерын бриф даалгана.</p>
            )}
          </Card>

          {OFFICE_TEAMS.map((team) => {
            const list = agents.filter((a) => a.team === team);
            if (!list.length) return null;
            const info = TEAM_INFO[team];
            const teamPending = list.reduce((n, a) => n + (pendingBy[a.id] ?? 0), 0);
            const teamRunning = list.some((a) => running.includes(a.id));
            return (
              <section key={team} className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
                  <span className="h-6 w-1.5 rounded-full" style={{ background: info?.tint }} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-semibold tracking-tight">
                      {team}
                      <span className="ml-2 text-sm font-normal text-zinc-500">
                        {list.length} агент{teamPending ? ` · ${teamPending} ноорог хүлээж байна` : ""}
                      </span>
                    </h2>
                    <p className="text-xs text-zinc-500">{info?.does}</p>
                  </div>
                  {admin && (
                    <Button size="sm" variant="secondary" disabled={!canRun} onClick={() => run(list.map((a) => a.id), team)}>
                      {teamRunning ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} {team}-ийг ажиллуулах
                    </Button>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{list.map(agentCard)}</div>
              </section>
            );
          })}
        </>
      )}

      {state && !state.needsSchema && tab === "review" && <ReviewQueue pending={pending} agents={agents} people={pickList} filter={filter} setFilter={setFilter} onDecide={decide} />}

      {state && !state.needsSchema && tab === "reports" && (
        <Card className="p-3">
          {state.recent.length ? <ul>{state.recent.map(logRow)}</ul> : <Empty icon={<Bot size={28} />} title="Тайлан алга" hint="Агентууд ажилласны дараа тайлан, шийдсэн ноорог энд гарна" />}
        </Card>
      )}

      {/* Нэг агентын дэлгэрэнгүй */}
      <Drawer
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open ? open.name : ""}
        subtitle={open && `${open.role} · ${open.team} · ${open.schedule}`}
        footer={
          open &&
          admin && (
            <Button variant="primary" disabled={!canRun} onClick={() => run([open.id], open.name)}>
              {running.includes(open.id) ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} {open.name}-г одоо ажиллуулах
            </Button>
          )
        }
      >
        {open && (
          <div className="space-y-5">
            {admin && open.last_error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">Сүүлийн ажиллагаа алдаатай: {open.last_error}</p>}
            <div>
              <Label>Юу олсон · {open.last_run ? relativeTime(open.last_run) : "ажиллаагүй"}</Label>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{open.summary || "Хараахан ажиллаагүй байна."}</p>
            </div>
            {open.next.length > 0 && (
              <div>
                <Label>Дараа хийх</Label>
                <ul className="space-y-2">
                  {open.next.map((x, i) => (
                    <li key={i} className="flex gap-2 text-sm">
                      <ArrowRight size={14} className="mt-0.5 shrink-0 text-zinc-400" />
                      <span>
                        <b className="font-medium">{x.title}</b>
                        <span className="block text-zinc-500">{x.why}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <Label>Даалгавар</Label>
              <form
                className="mb-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const input = e.currentTarget.elements.namedItem("t") as HTMLInputElement;
                  void addTask(open.id, input.value).then((ok) => ok && (input.value = ""));
                }}
              >
                <input name="t" placeholder={`${open.name}-д даалгавар өгөх…`} className="field h-10 min-w-0 flex-1 rounded-full" />
                <Button variant="primary" disabled={saving} aria-label="Даалгавар өгөх">
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                </Button>
              </form>
              <ul className="space-y-2">{tasks.filter((t) => t.agent === open.id).map(taskRow)}</ul>
            </div>
            {(pendingBy[open.id] ?? 0) > 0 && (
              <button onClick={() => (setFilter(open.id), setTab("review"), setOpenId(null))} className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-line p-3 text-left text-sm">
                <span>
                  <b className="font-medium">{pendingBy[open.id]}</b> ноорог таныг хүлээж байна
                  {pendingBy[open.id] >= PENDING_LIMIT && <span className="ml-1 text-xs text-amber-600">· дүүрсэн, шинийг нэмэхгүй</span>}
                </span>
                <span className="text-xs font-medium text-zinc-500">Хянах →</span>
              </button>
            )}
            {admin && (
            <div>
              <Label>Сүүлийн ажил</Label>
              {state?.recent.some((l) => l.agent === open.id) ? (
                <ul className="-mx-3">{state.recent.filter((l) => l.agent === open.id).slice(0, 6).map(logRow)}</ul>
              ) : (
                <p className="text-xs text-zinc-400">Одоогоор алга</p>
              )}
            </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Нэг тайлан/ноорогийн бүтэн эх */}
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
