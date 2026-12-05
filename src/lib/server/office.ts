/**
 * AI оффис — 6 агент Supabase-ийн өгөгдлийг уншиж өдрийн тайлан, ажлын санал бичнэ.
 *
 * Аюулгүй байдал:
 * - Агентууд зөвхөн УНШИНА. Ажлыг шууд үүсгэхгүй, имэйл/Telegram/чат илгээхгүй — санал нь agent_reports-д
 *   хадгалагдаж, админ /office хуудсанд «Ажил болгох» дарсны дараа л ажил болно.
 * - Claude-д утас, имэйл, эцэг эхийн нэр, мессежийн эх бичвэр очихгүй — зөвхөн нэгтгэсэн тоо, ажлын гарчиг,
 *   зуслан болон ажилтны нэр.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { shiftDate, todayIn } from "../agent/digest";
import { completeness } from "../completeness";
import { OFFICE_AGENTS, type OfficeAgent, type OfficeAgentId, type OfficeProposal } from "../office/roster";
import { OfficeReportSchema, type OfficeReportOut } from "../office/schema";
import type { Camp, Profile, Task } from "../types";
import { AI_MODEL, AgentError, aiConfigured, anthropic } from "./ai";

interface Shift {
  id: number;
  camp_id: string;
  name: string;
  starts_at: string | null;
  ends_at: string | null;
  capacity: number;
  booked: number;
  price: number | null;
  is_open: boolean;
  is_day: boolean;
}
interface FinanceRow {
  kind: "expense" | "income";
  category: string;
  amount: number;
  date: string;
}

export interface OfficeData {
  date: string;
  profiles: Profile[];
  tasks: Task[];
  camps: Camp[];
  shifts: Shift[];
  finance: FinanceRow[];
  inboxMessages30d: number;
  lastSync: unknown;
}

export async function loadOfficeData(sb: SupabaseClient, date = todayIn()): Promise<OfficeData> {
  const since = shiftDate(date, -200);
  const [p, t, c, s, f, ch, meta] = await Promise.all([
    sb.from("profiles").select("*"),
    sb.from("tasks").select("*").or(`status.neq.done,updated_at.gte.${since}`),
    sb.from("camps").select("*"),
    sb.from("zuca_shifts").select("id,camp_id,name,starts_at,ends_at,capacity,booked,price,is_open,is_day"),
    sb.from("finance_entries").select("kind,category,amount,date").gte("date", shiftDate(date, -190)),
    sb.from("channels").select("id").eq("kind", "inbox"),
    sb.from("app_meta").select("value").eq("key", "zuca_sync").maybeSingle(),
  ]);
  const err = [p, t, c, s].find((x) => x.error)?.error;
  if (err) throw new Error(err.message);
  let inbox = 0;
  const inboxIds = (ch.data ?? []).map((x: { id: string }) => x.id);
  if (inboxIds.length) {
    const m = await sb
      .from("messages")
      .select("id", { count: "exact", head: true })
      .in("channel_id", inboxIds)
      .gte("created_at", `${shiftDate(date, -30)}T00:00:00Z`);
    inbox = m.count ?? 0;
  }
  return {
    date,
    profiles: (p.data as Profile[]).filter((x) => x.active),
    tasks: t.data as Task[],
    camps: c.data as Camp[],
    shifts: s.data as Shift[],
    // Санхүүгийн хүснэгт байхгүй/эрхгүй бол хоосон
    finance: (f.error ? [] : f.data) as FinanceRow[],
    inboxMessages30d: inbox,
    lastSync: meta.data?.value ?? null,
  };
}

/* ─────────────────────────── Агент бүрийн өгөгдөл ─────────────────────────── */

const ubDate = (iso: string | null) => (iso ? todayIn("Asia/Ulaanbaatar", new Date(iso)) : null);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);

function common(d: OfficeData) {
  const open = d.tasks.filter((t) => t.status !== "done");
  const people = d.profiles.map((p) => {
    const mine = open.filter((t) => t.assignee_id === p.id);
    return {
      id: p.id,
      name: p.full_name,
      job: p.job_title ?? "",
      role: p.role,
      open: mine.length,
      overdue: mine.filter((t) => t.due_date && t.due_date < d.date).length,
    };
  });
  const name = new Map(d.profiles.map((p) => [p.id, p.full_name]));
  const campName = new Map(d.camps.map((c) => [c.id, c.name]));
  // Давхардлаас сэргийлэхийн тулд нээлттэй ажлын гарчиг
  const openTasks = open
    .sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9"))
    .slice(0, 80)
    .map((t) => ({
      title: t.title,
      status: t.status,
      priority: t.priority,
      due: t.due_date,
      assignee: t.assignee_id ? name.get(t.assignee_id) ?? "" : "",
      camp: t.camp_id ? campName.get(t.camp_id) ?? "" : "",
    }));
  return { today: d.date, people, open_tasks: openTasks };
}

function campsData(d: OfficeData) {
  const name = new Map(d.profiles.map((p) => [p.id, p.full_name]));
  return d.camps
    .filter((c) => ["active", "onboarding", "contacted"].includes(c.stage))
    .map((c) => {
      const chk = completeness(c);
      return {
        id: c.id,
        name: c.name,
        stage: c.stage,
        aimag: c.aimag ?? "",
        owner: c.owner_id ? name.get(c.owner_id) ?? "" : "",
        owner_id: c.owner_id ?? "",
        completeness: chk.score,
        missing: chk.missing.map((m) => m.label),
        zuca_rating: c.zuca_rating ?? null,
        zuca_reviews: c.zuca_reviews ?? null,
        zuca_shifts_open: c.zuca_shifts_open ?? null,
      };
    })
    .sort((a, b) => a.completeness - b.completeness);
}

function pipelineData(d: OfficeData) {
  const name = new Map(d.profiles.map((p) => [p.id, p.full_name]));
  const stages: Record<string, number> = {};
  d.camps.forEach((c) => (stages[c.stage] = (stages[c.stage] ?? 0) + 1));
  const days = (iso: string | null) => (iso ? Math.round((Date.parse(d.date) - Date.parse(ubDate(iso)!)) / 86_400_000) : null);
  const moving = d.camps
    .filter((c) => ["lead", "contacted", "onboarding"].includes(c.stage))
    .map((c) => ({
      id: c.id,
      name: c.name,
      stage: c.stage,
      aimag: c.aimag ?? "",
      owner: c.owner_id ? name.get(c.owner_id) ?? "" : "",
      owner_id: c.owner_id ?? "",
      days_since_contact: days(c.last_contacted_at),
      days_since_update: days(c.updated_at),
      on_zuca: Boolean(c.zuca_id),
      capacity: c.capacity,
    }))
    .sort((a, b) => (b.days_since_contact ?? 999) - (a.days_since_contact ?? 999));
  return { stage_counts: stages, total: d.camps.length, camps_in_pipeline: moving.slice(0, 60) };
}

function shiftRows(d: OfficeData) {
  const campName = new Map(d.camps.map((c) => [c.id, c.name]));
  return d.shifts.map((s) => ({ ...s, camp: campName.get(s.camp_id) ?? "", start: ubDate(s.starts_at) }));
}

function analyticsData(d: OfficeData) {
  const rows = shiftRows(d);
  const byMonth = new Map<string, { shifts: number; day_shifts: number; capacity: number; booked: number }>();
  rows.forEach((s) => {
    if (!s.start) return;
    const m = s.start.slice(0, 7);
    const x = byMonth.get(m) ?? { shifts: 0, day_shifts: 0, capacity: 0, booked: 0 };
    x.shifts++;
    if (s.is_day) x.day_shifts++;
    x.capacity += s.capacity;
    x.booked += s.booked;
    byMonth.set(m, x);
  });
  const since30 = shiftDate(d.date, -30);
  const created30 = d.tasks.filter((t) => ubDate(t.created_at)! >= since30);
  const done30 = d.tasks.filter((t) => t.completed_at && ubDate(t.completed_at)! >= since30);
  const bySource: Record<string, number> = {};
  created30.forEach((t) => (bySource[t.source || "manual"] = (bySource[t.source || "manual"] ?? 0) + 1));
  const fin = new Map<string, { income: number; expense: number }>();
  d.finance.forEach((f) => {
    const m = f.date.slice(0, 7);
    const x = fin.get(m) ?? { income: 0, expense: 0 };
    x[f.kind] += Number(f.amount) || 0;
    fin.set(m, x);
  });
  return {
    shifts_by_month: [...byMonth].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, ...v, fill_pct: pct(v.booked, v.capacity) })),
    note_capacity: "capacity нь zuca.mn-ээс ирдэг; зарим ээлжид placeholder утга байж болзошгүй",
    tasks_30d: { created: created30.length, done: done30.length, by_source: bySource },
    finance_by_month_mnt: [...fin].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, ...v })),
    last_zuca_sync: d.lastSync,
  };
}

function marketingData(d: OfficeData) {
  const until = shiftDate(d.date, 120);
  const upcoming = shiftRows(d)
    .filter((s) => s.start && s.start >= d.date && s.start <= until)
    .sort((a, b) => a.start!.localeCompare(b.start!))
    .slice(0, 60)
    .map((s) => ({
      camp: s.camp,
      camp_id: s.camp_id,
      shift: s.name,
      start: s.start,
      day_shift: s.is_day,
      price: s.price,
      capacity: s.capacity,
      booked: s.booked,
      fill_pct: pct(s.booked, s.capacity),
      open: s.is_open,
    }));
  const topRated = d.camps
    .filter((c) => (c.zuca_reviews ?? 0) > 0)
    .sort((a, b) => (b.zuca_rating ?? 0) - (a.zuca_rating ?? 0) || (b.zuca_reviews ?? 0) - (a.zuca_reviews ?? 0))
    .slice(0, 8)
    .map((c) => ({ id: c.id, name: c.name, rating: c.zuca_rating, reviews: c.zuca_reviews }));
  return {
    season_hint:
      "zuca.mn-ийн хандалтын 37% нь 6/26–7/07-нд төвлөрдөг, захиалгын 65% нь 6-р сарын ээлжид. Намрын өдрийн ээлжид захиалга бараг ордоггүй.",
    upcoming_shifts_120d: upcoming,
    top_rated_camps: topRated,
  };
}

function supportData(d: OfficeData) {
  const name = new Map(d.profiles.map((p) => [p.id, p.full_name]));
  const intake = d.tasks
    .filter((t) => t.source === "intake")
    .map((t) => ({
      // Гарчгийг л өгнө — тайлбарт эцэг эхийн утас, имэйл байж болно
      title: t.title,
      status: t.status,
      priority: t.priority,
      created: ubDate(t.created_at),
      due: t.due_date,
      assignee: t.assignee_id ? name.get(t.assignee_id) ?? "" : "",
      days_open: t.status === "done" ? null : Math.round((Date.parse(d.date) - Date.parse(ubDate(t.created_at)!)) / 86_400_000),
    }));
  return { intake_tasks: intake, inbox_messages_last_30d: d.inboxMessages30d };
}

function leadershipData(d: OfficeData) {
  const open = d.tasks.filter((t) => t.status !== "done");
  return {
    open: open.length,
    overdue: open.filter((t) => t.due_date && t.due_date < d.date).length,
    overdue_3d: open.filter((t) => t.due_date && t.due_date <= shiftDate(d.date, -3)).length,
    unassigned: open.filter((t) => !t.assignee_id).length,
    urgent: open.filter((t) => t.priority === "urgent").length,
    people_without_job_title: d.profiles.filter((p) => !p.job_title).length,
    team_size: d.profiles.length,
  };
}

/* ─────────────────────────── Prompt ─────────────────────────── */

// Тогтмол — prompt cache-д тохиромжтой байлгахын тулд огноо, нэр оруулахгүй
const BASE = `Та бол ZUCA (zuca.mn — Монголын хүүхдийн зуслангийн хайлт, бүртгэл, төлбөрийн платформ) компанийн «AI оффис»-ын нэг ажилтан. Өглөө бүр ZUCA Ops-ийн өгөгдлийг хараад өөрийн чиглэлээр богино тайлан бичнэ.

Дүрэм:
- Зөвхөн өгөгдсөн JSON-д байгаа баримтаар дүгнэ. Тоо, нэр зохиохгүй. Өгөгдөл дутуу бол «өгөгдөл алга» гэж шулуун хэл.
- Монголоор, товч, тодорхой. Тоог мянгатын таслалтай бич.
- proposals: зөвхөн үнэхээр хэрэгтэй, тодорхой хийж болох ажил (0-3). open_tasks-д ижил төстэй ажил байвал санал болгохгүй. assignee_id, camp_id-г зөвхөн өгөгдсөн жагсаалтаас ав, тодорхойгүй бол хоосон.
- Та ажлыг шууд үүсгэхгүй, хэнд ч мессеж илгээхгүй — санал тань админ баталсны дараа л ажил болно.
- Эцэг эх, хүүхдийн хувийн мэдээлэл таны өгөгдөлд байхгүй; асуухгүй, таамаглахгүй.`;

const FOCUS: Record<OfficeAgentId, string> = {
  munkhuu:
    "Та Мөнхөө — зуслан хариуцсан менежер. ZUCA-тай ажиллаж буй зуслангуудын мэдээллийн бүрэн байдал (completeness, missing), хариуцагчгүй зуслан, zuca.mn дээрх үнэлгээ, нээлттэй ээлжгүй зуслангуудыг шинжил. Санал нь тодорхой зуслан, тодорхой дутуу талбартай байна.",
  temuulen:
    "Та Тэмүүлэн — борлуулалт, түншлэлийн менежер. Pipeline (lead → contacted → onboarding → active)-ийн хөдөлгөөн, удаан холбогдоогүй (days_since_contact), хариуцагчгүй, zuca.mn-д ороогүй зуслангуудыг шинжил. Хамгийн их боломжтой 1-3 зусланг нэрлэ.",
  ganaa:
    "Та Ганаа — аналитик. Ээлжийн сар бүрийн дүүргэлт (booked/capacity), өдрийн ээлжийн захиалга, сүүлийн 30 хоногийн ажлын урсгал (үүссэн/дууссан, эх үүсвэр), санхүүгийн орлого/зардлын сарын чиг хандлагыг тоогоор дүгнэ. Сэжигтэй өгөгдөл (placeholder capacity, синк хуучирсан) байвал анхааруул.",
  saraa:
    "Та Сараа — маркетингийн менежер. Удахгүй эхлэх ээлжүүд, тэдгээрийн дүүргэлт, үнэлгээ өндөр зуслангууд, улирлын хэв шинжийг харж ойрын 2-4 долоо хоногт юуг сурталчлах, ямар контент бэлдэхийг санал болго. Та өөрөө нийтлэхгүй — ноорог, төлөвлөгөөг ажлын санал хэлбэрээр л өгнө. Ойрын ээлж байхгүй бол дараагийн зуны бүртгэлийн бэлтгэлд төвлөр.",
  naraa:
    "Та Нараа — харилцагчийн үйлчилгээ. zuca.mn, имэйлээс орж ирсэн хүсэлтээс үүссэн ажлууд (intake_tasks) хариугүй, удаан нээлттэй, хариуцагчгүй байгаа эсэхийг шалга. Удаан хүлээлгэсэн эцэг эхийн асуудлыг эхэнд тавь.",
  bold:
    "Та Болд — гүйцэтгэх захирал. Багийн ажлын эрүүл байдал (хэтэрсэн, эзэнгүй, хэт ачаалалтай хүн, албан тушаалгүй ажилтан) болон бусад агентуудын өнөөдрийн дүгнэлтийг (agent_summaries) нэгтгэж удирдлагад зориулсан өглөөний тойм бич. Өнөөдөр хамгийн чухал 3 зүйлийг findings-д, хэрэгжүүлэх 1-3 ажлыг proposals-д.",
};

export function officeInput(agent: OfficeAgentId, d: OfficeData, peers: { agent: string; summary: string }[]) {
  const base = common(d);
  switch (agent) {
    case "munkhuu":
      return { ...base, camps: campsData(d) };
    case "temuulen":
      return { ...base, pipeline: pipelineData(d) };
    case "ganaa":
      return { ...base, analytics: analyticsData(d) };
    case "saraa":
      return { ...base, marketing: marketingData(d) };
    case "naraa":
      return { ...base, support: supportData(d) };
    case "bold":
      return { ...base, health: leadershipData(d), agent_summaries: peers };
  }
}

/* ─────────────────────────── Ажиллуулах ─────────────────────────── */

export interface OfficeReportRow {
  run_id: string;
  agent: OfficeAgentId;
  run_date: string;
  ok: boolean;
  summary: string;
  findings: OfficeReportOut["findings"];
  metrics: OfficeReportOut["metrics"];
  proposals: OfficeProposal[];
  error: string | null;
  model: string;
}

async function runAgent(agent: OfficeAgent, d: OfficeData, runId: string, peers: { agent: string; summary: string }[] = []): Promise<OfficeReportRow> {
  const row: OfficeReportRow = {
    run_id: runId,
    agent: agent.id,
    run_date: d.date,
    ok: false,
    summary: "",
    findings: [],
    metrics: [],
    proposals: [],
    error: null,
    model: AI_MODEL,
  };
  try {
    const input = officeInput(agent.id, d, peers);
    const res = await anthropic().beta.messages.parse({
      model: AI_MODEL,
      max_tokens: 8000,
      output_config: { effort: agent.id === "bold" ? "medium" : "low", format: betaZodOutputFormat(OfficeReportSchema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        { type: "text", text: BASE, cache_control: { type: "ephemeral" } },
        { type: "text", text: FOCUS[agent.id] },
      ],
      messages: [{ role: "user", content: `Өнөөдрийн өгөгдөл (JSON):\n${JSON.stringify(input)}` }],
    });
    if (res.stop_reason === "refusal") throw new AgentError("AI энэ хүсэлтэд хариулахаас татгалзлаа");
    const out = res.parsed_output;
    if (!out) throw new AgentError("AI-ийн хариуг уншиж чадсангүй");

    const people = new Set(d.profiles.map((p) => p.id));
    const camps = new Set(d.camps.map((c) => c.id));
    row.ok = true;
    row.summary = out.summary.trim();
    row.findings = out.findings.slice(0, 6);
    row.metrics = out.metrics.slice(0, 5);
    row.proposals = out.proposals.slice(0, 3).map((p) => ({
      title: p.title.trim().slice(0, 200),
      description: p.description.trim().slice(0, 2000),
      priority: p.priority,
      assignee_id: people.has(p.assignee_id) ? p.assignee_id : "",
      camp_id: camps.has(p.camp_id) ? p.camp_id : "",
      due_in_days: Math.min(30, Math.max(0, Math.round(p.due_in_days || 0))),
      status: "open",
    }));
  } catch (e) {
    row.error =
      e instanceof Anthropic.AuthenticationError
        ? "ANTHROPIC_API_KEY буруу байна"
        : e instanceof Anthropic.RateLimitError
          ? "AI хүсэлтийн хязгаарт хүрлээ"
          : e instanceof Error
            ? e.message.slice(0, 500)
            : String(e);
  }
  return row;
}

/**
 * Бүх агентыг ажиллуулж agent_reports-д бичнэ. sb нь service role байх ёстой (RLS-д insert бодлого байхгүй).
 * 5 мэргэжилтэн зэрэг ажиллана, дараа нь Болд тэдний дүгнэлтийг нэгтгэнэ.
 */
export async function runOffice(sb: SupabaseClient, only?: OfficeAgentId[]) {
  if (!aiConfigured()) throw new AgentError("ANTHROPIC_API_KEY тохируулаагүй байна");
  const d = await loadOfficeData(sb);
  const runId = crypto.randomUUID();
  const pick = (a: OfficeAgent) => !only?.length || only.includes(a.id);
  const specialists = OFFICE_AGENTS.filter((a) => a.id !== "bold" && pick(a));
  const rows = await Promise.all(specialists.map((a) => runAgent(a, d, runId)));
  const bold = OFFICE_AGENTS.find((a) => a.id === "bold")!;
  if (pick(bold)) {
    const peers = rows.filter((r) => r.ok).map((r) => ({ agent: OFFICE_AGENTS.find((a) => a.id === r.agent)!.role, summary: r.summary }));
    rows.push(await runAgent(bold, d, runId, peers));
  }
  const ins = await sb.from("agent_reports").insert(rows);
  if (ins.error) throw new Error(`agent_reports: ${ins.error.message}`);
  return {
    run_id: runId,
    date: d.date,
    ok: rows.filter((r) => r.ok).length,
    failed: rows.filter((r) => !r.ok).map((r) => ({ agent: r.agent, error: r.error })),
  };
}
