/**
 * Агентын оффис (v12) — 12 агент, тэдний ноорог/тайлан, даалгавар. Supabase office_* хүснэгтүүдийн төрөл.
 * Client болон server хоёулаа ашиглана — нууц юм энд бүү нэм.
 */
export interface OfficeAgentRow {
  id: string;
  name: string;
  role: string;
  team: string;
  hex: string;
  schedule: string;
  sort: number;
  status: "idle" | "working";
  current: string;
  summary: string;
  last_run: string | null;
}

export type OfficeLogKind = "review" | "report" | "note";
export type OfficeLogStatus = "pending" | "approved" | "rejected" | "expired";

export interface OfficeLog {
  id: string;
  agent: string;
  kind: OfficeLogKind;
  title: string;
  /** Жагсаалтад зөвхөн хүлээгдэж буй ноорогт ирнэ; бусдыг /api/office/log?id= -аар татна */
  body?: string;
  link: string | null;
  ref: string | null;
  status: OfficeLogStatus | null;
  urgent: boolean;
  due: string | null;
  feedback: string | null;
  reviewed_at: string | null;
  task_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OfficeTask {
  id: string;
  agent: string;
  title: string;
  detail: string;
  status: "todo" | "doing" | "done";
  by: "orshikh" | "agent";
  result: string | null;
  link: string | null;
  created_at: string;
  done_at: string | null;
}

/** Ганаагийн 2 цаг тутмын анализ (office_docs: analysis/latest) */
export interface OfficeAnalysis {
  at?: string;
  headline?: string;
  insights?: { level: "alert" | "warn" | "info"; title: string; detail?: string; action?: string; owner?: string }[];
  kpis?: Partial<Record<"gaAvg7" | "winterShifts" | "winterSeats" | "winterBooked" | "opsOpen" | "opsOverdue" | "pending", number>>;
  gaDaily?: { d: string; s: number; u: number; v: number }[];
}

export interface OfficeSnapshot {
  agents: OfficeAgentRow[];
  pending: OfficeLog[];
  recent: OfficeLog[];
  tasks: OfficeTask[];
  analysis: OfficeAnalysis | null;
  analysisAt: string | null;
  decided7d: number;
  needsSchema?: boolean;
  error?: string;
}

export const OFFICE_TEAMS = ["Удирдлага", "Маркетинг", "Харилцагч", "Бүтээгдэхүүн"] as const;

/** Агент бүрийн хүлээгдэж буй ноорогийн дээд хязгаар (office_log_add функцтэй ижил) */
export const PENDING_LIMIT = 6;

/** Зөвхөн https холбоосыг UI-д идэвхтэй болгоно */
export const safeLink = (u: string | null | undefined) => (u && /^https:\/\//.test(u) ? u : null);
