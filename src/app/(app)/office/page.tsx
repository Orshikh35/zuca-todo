"use client";

import { Bot, ExternalLink, Loader2, Play } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DocText } from "@/components/office/doc-text";
import { AgentDrawer, HumanDrawer } from "@/components/office/person-drawer";
import { ReviewQueue, type ReviewAction } from "@/components/office/review-queue";
import { TeamReport, type HumanStat } from "@/components/office/team-report";
import { Button, Card, Drawer, Empty, Segmented } from "@/components/ui";
import { useStore } from "@/lib/data/store";
import { splitTitle } from "@/lib/office/report";
import { safeLink, type OfficeAgentHistory, type OfficeAgentRow, type OfficeLog, type OfficeSnapshot, type OfficeTask } from "@/lib/office/team";
import { isAdmin } from "@/lib/permissions";
import { isOverdue, relativeTime } from "@/lib/utils";

/** Гурван дэлгэц: хэн юу хийсэн (Тайлан), юуг шийдэх (Зөвшөөрөл), 3D оффис */
type Tab = "reports" | "review" | "office";

const EMPTY: OfficeSnapshot = { agents: [], pending: [], recent: [], tasks: [], ai: false, admin: false, me: "", decided7d: 0 };

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init && { ...init, headers: { "Content-Type": "application/json" } });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error || `Алдаа (${res.status})`);
  return json;
}
const loadHistory = (id: string) => call<OfficeAgentHistory>(`/api/office/agent?id=${encodeURIComponent(id)}`);

export default function OfficePage() {
  const { me, mode, refresh, toast, tasks: opsTasks, profiles, updateTask } = useStore();
  const [state, setState] = useState<OfficeSnapshot | null>(null);
  const [tab, setTab] = useState<Tab>("reports");
  const [openId, setOpenId] = useState<string | null>(null);
  const [humanId, setHumanId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [viewing, setViewing] = useState<OfficeLog | null>(null);
  const [saving, setSaving] = useState(false);
  /** Одоо гараар ажиллуулж буй агентууд */
  const [running, setRunning] = useState<string[]>([]);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Шийдвэр илгээгдэж дуусаагүй үед ирсэн хуучин төлөв дэлгэцийг буцааж дарахаас сэргийлнэ */
  const deciding = useRef(0);
  // Админ: ноорог шийднэ, агент ажиллуулна. Ажилтан: агентуудыг харна, даалгавар өгнө, өөрийн ажлыг хянана.
  const admin = state?.admin ?? isAdmin(me);

  const load = useCallback(async () => {
    const before = deciding.current;
    try {
      const next = await call<OfficeSnapshot>("/api/office/state");
      if (before === deciding.current && before % 2 === 0) setState(next);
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
  const nameOf = useCallback((id: string) => agents.find((a) => a.id === id)?.name ?? id, [agents]);

  const people = useMemo(() => profiles.filter((p) => p.active && (p.access ?? "approved") === "approved"), [profiles]);
  // Админ бүх ажилтныг, ажилтан зөвхөн өөрийгөө харна
  const humans = useMemo<HumanStat[]>(() => {
    const week = Date.now() - 7 * 86400_000;
    return people
      .filter((p) => admin || p.id === me?.id)
      .map((p) => {
        const mine = opsTasks.filter((t) => t.assignee_id === p.id);
        const open = mine.filter((t) => t.status !== "done");
        return {
          p,
          open: open.length,
          overdue: open.filter((t) => isOverdue(t.due_date, false)).length,
          done7: mine.filter((t) => t.status === "done" && t.completed_at && Date.parse(t.completed_at) >= week).length,
        };
      });
  }, [people, opsTasks, admin, me?.id]);

  const fail = useCallback((e: unknown) => toast(e instanceof Error ? e.message : "Алдаа", "error"), [toast]);

  async function run(ids: string[]) {
    if (running.length) return;
    setRunning(ids);
    // Ажиллаж байх хооронд агентуудын төлөвийг ойр ойрхон шинэчилнэ
    poll.current = setInterval(() => void load(), 5000);
    try {
      const r = await call<{ ok: number; failed: { agent: string; error: string }[] }>("/api/office/run", { method: "POST", body: JSON.stringify({ agents: ids.length === agents.length ? [] : ids }) });
      toast(r.failed.length ? `${r.ok} агент дууслаа, ${r.failed.length} нь алдаатай: ${r.failed[0].error}` : `${r.ok} агент ажлаа дуусгалаа`, r.failed.length ? "error" : "ok");
    } catch (e) {
      fail(e);
    } finally {
      if (poll.current) clearInterval(poll.current);
      poll.current = null;
      setRunning([]);
      void load();
    }
  }

  const decide = useCallback(
    async (ids: string[], action: ReviewAction, feedback?: string, assigneeId?: string) => {
      const gone = new Set(ids);
      // Дараагийнх нь шууд нээгдэнэ; амжилтгүй бол доор буцааж ачаална
      deciding.current++;
      setState((s) => s && { ...s, pending: s.pending.filter((l) => !gone.has(l.id)) });
      let ok = true;
      try {
        await call("/api/office/review", { method: "POST", body: JSON.stringify({ ids, action, feedback, assignee_id: assigneeId }) });
        if (action === "task") void refresh().catch(() => {});
      } catch (e) {
        ok = false;
        fail(e);
      }
      deciding.current++;
      await load();
      return ok;
    },
    [fail, load, refresh],
  );
  const undo = useCallback(
    async (ids: string[]) => {
      let ok = true;
      deciding.current++;
      try {
        await call("/api/office/review", { method: "POST", body: JSON.stringify({ ids, action: "undo" }) });
      } catch (e) {
        ok = false;
        fail(e);
      }
      deciding.current++;
      await load();
      return ok;
    },
    [fail, load],
  );

  async function addTask(agent: string, title: string) {
    if (!title.trim()) return false;
    setSaving(true);
    try {
      const r = await call<{ task: OfficeTask }>("/api/office/tasks", { method: "POST", body: JSON.stringify({ agent, title }) });
      setState((s) => (s ? { ...s, tasks: [r.task, ...s.tasks] } : s));
      toast(`${nameOf(agent)} дараагийн ажиллагаандаа хамгийн түрүүнд хийнэ`);
      return true;
    } catch (e) {
      fail(e);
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
      fail(e);
    }
  }
  async function dropTask(t: OfficeTask) {
    try {
      await call(`/api/office/tasks?id=${encodeURIComponent(t.id)}`, { method: "DELETE" });
      setState((s) => (s ? { ...s, tasks: s.tasks.filter((x) => x.id !== t.id) } : s));
    } catch (e) {
      fail(e);
    }
  }
  async function view(l: OfficeLog) {
    setViewing(l);
    if (l.body !== undefined) return;
    try {
      const r = await call<{ log: OfficeLog }>(`/api/office/log?id=${encodeURIComponent(l.id)}`);
      setViewing((v) => (v?.id === l.id ? r.log : v));
    } catch (e) {
      setViewing(null);
      fail(e);
    }
  }
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);
  const review = (agent: string) => {
    setFilter(agent);
    setOpenId(null);
    setTab("review");
  };

  if (mode !== "supabase") {
    return (
      <Card className="p-6">
        <Empty icon={<Bot size={28} />} title="Агентын оффис Supabase холбогдсон үед ажиллана" hint="Demo горимд агентууд ажиллахгүй" />
      </Card>
    );
  }

  const isBusy = (id: string) => running.includes(id) || agents.find((a) => a.id === id)?.status === "working";
  const canRun = admin && !!state?.ai && !running.length;
  const open: OfficeAgentRow | undefined = openId ? agents.find((a) => a.id === openId) : undefined;
  const ready = state && !state.needsSchema;
  const human = humans.find((h) => h.p.id === humanId);

  return (
    <div className="mx-auto max-w-[1180px]">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Оффис</h1>
        <div className="flex items-center gap-2">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { id: "reports" as Tab, label: "Тайлан" },
              ...(admin ? [{ id: "review" as Tab, label: pending.length ? `Зөвшөөрөл ${pending.length}` : "Зөвшөөрөл" }] : []),
              { id: "office" as Tab, label: "3D" },
            ]}
          />
          {admin && (
            <Button className="size-10 !px-0" disabled={!canRun} onClick={() => run(agents.map((a) => a.id))} title={running.length ? "Ажиллаж байна, 2-4 минут болно" : "Бүх агентыг одоо ажиллуулах"} aria-label="Бүх агентыг одоо ажиллуулах">
              {running.length ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} />}
            </Button>
          )}
        </div>
      </header>

      {!state && (
        <Card className="grid place-items-center p-16 text-zinc-400">
          <Loader2 className="animate-spin" />
        </Card>
      )}
      {state?.needsSchema && (
        <Card className="p-5 text-sm">
          <b>Supabase схем шинэчлэх шаардлагатай.</b> SQL Editor дээр <code>supabase/migrations/v12-agent-office.sql</code>-ийг ажиллуулна уу.
        </Card>
      )}
      {ready && admin && !state.ai && (
        <Card className="mb-5 p-5 text-sm">
          <b>Агентууд ажиллах боломжгүй байна.</b> Vercel → Environment Variables-д <code>ANTHROPIC_API_KEY</code> болон <code>SUPABASE_SERVICE_ROLE_KEY</code>-г оруулаад дахин deploy хийнэ үү.
        </Card>
      )}
      {state?.error && <Card className="mb-5 p-5 text-sm text-red-600">{state.error}</Card>}

      {ready && tab === "reports" && agents.length > 0 && (
        <TeamReport agents={agents} pending={pending} tasks={tasks} humans={humans} admin={admin} isBusy={isBusy} onAgent={setOpenId} onHuman={setHumanId} onReview={() => review("all")} />
      )}
      {ready && tab === "review" && (
        <ReviewQueue
          pending={pending}
          decided={state.decided ?? []}
          agents={agents}
          people={[...people].sort((a, b) => Number(b.id === me?.id) - Number(a.id === me?.id)).map((p) => ({ id: p.id, name: p.id === me?.id ? "Надад" : p.full_name }))}
          filter={filter}
          setFilter={setFilter}
          onDecide={decide}
          onUndo={undo}
          onView={view}
        />
      )}
      {/* Анхны 3D оффис — ZUCA Ops-ийн өгөгдлөөр. public/office-3d.html */}
      {ready && tab === "office" && (
        <iframe
          src={`/office-3d.html?theme=${typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light"}`}
          title="ZUCA агентуудын 3D оффис"
          className="block h-[calc(100dvh-13rem)] min-h-[420px] w-full rounded-[1.75rem] border border-line bg-surface lg:h-[calc(100dvh-7.5rem)]"
        />
      )}

      <AgentDrawer
        agent={open}
        tasks={tasks}
        waiting={pending.filter((l) => l.agent === openId).length}
        admin={admin}
        busy={!!openId && !!isBusy(openId)}
        canRun={canRun}
        saving={saving}
        meId={state?.me ?? ""}
        nameOf={nameOf}
        onClose={() => setOpenId(null)}
        onRun={() => openId && run([openId])}
        onReview={() => openId && review(openId)}
        onView={view}
        onAddTask={(title) => (openId ? addTask(openId, title) : Promise.resolve(false))}
        onSetTask={setTask}
        onDropTask={dropTask}
        loadHistory={loadHistory}
      />
      <HumanDrawer
        stat={human}
        tasks={opsTasks.filter((t) => t.assignee_id === humanId)}
        people={people}
        admin={admin}
        agentTasks={tasks.filter((t) => t.by === "orshikh" && t.created_by === humanId)}
        nameOf={nameOf}
        onClose={() => setHumanId(null)}
        onDone={(t) => void updateTask(t.id, { status: "done" })}
        onAssign={(t, to) => void updateTask(t.id, { assignee_id: to })}
        onReopen={(t) => void setTask(t, "todo")}
      />

      {/* Шийдсэн эсвэл өмнө бэлдсэн ноорогийн бүтэн эх */}
      <Drawer
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? splitTitle(viewing.title).title : ""}
        subtitle={viewing && `${nameOf(viewing.agent)} · ${relativeTime(viewing.created_at)}`}
      >
        {viewing?.body === undefined ? (
          <div className="grid place-items-center py-10 text-zinc-400">
            <Loader2 className="animate-spin" />
          </div>
        ) : (
          <div className="space-y-5">
            {viewing.feedback && <p className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-amber-900">Санал: {viewing.feedback}</p>}
            {viewing.body ? <DocText text={viewing.body} /> : <p className="text-[15px] text-zinc-500">Энэ ноорогийн текст ирээгүй байна.</p>}
            {safeLink(viewing.link) && (
              <a href={safeLink(viewing.link)!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700">
                <ExternalLink size={14} /> Холбоос нээх
              </a>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
