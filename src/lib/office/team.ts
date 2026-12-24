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
  /** Дараагийн удаа хийхээр төлөвлөсөн зүйлс */
  next: { title: string; why: string }[];
  last_error: string | null;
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
  /** orshikh = хүн (багийн ажилтан) өгсөн, agent = агент хооронд */
  by: "orshikh" | "agent";
  created_by: string | null;
  /** Агент хоорондын даалгаврыг хэн дамжуулсан */
  from_agent: string | null;
  result: string | null;
  link: string | null;
  created_at: string;
  done_at: string | null;
}

export interface OfficeSnapshot {
  /** full=1 үед: хурлын төлөв, zuca.mn-ийн самбарын өгөгдөл (3D оффисын хуудсанд) */
  docs?: { collection: string; id: string; data: unknown }[];
  agents: OfficeAgentRow[];
  pending: OfficeLog[];
  recent: OfficeLog[];
  tasks: OfficeTask[];
  /** ANTHROPIC_API_KEY, service role тохируулсан эсэх — «Ажиллуулах» товч идэвхтэй байх нөхцөл */
  ai: boolean;
  /** Нэвтэрсэн хүн админ эсэх ба түүний profile id */
  admin: boolean;
  me: string;
  decided7d: number;
  /** Сүүлд шийдсэн ноорог (эхгүй, зөвхөн админд) */
  decided?: OfficeLog[];
  needsSchema?: boolean;
  error?: string;
}

/** Нэг агентын ажлын түүх — /api/office/agent?id= */
export interface OfficeAgentHistory {
  /** Сүүлийн 14 өдрийн тайлан, эхтэйгээ */
  reports: OfficeLog[];
  /** Сүүлийн ноорогууд (хүлээгдэж буй, шийдсэн), эхгүй */
  drafts: OfficeLog[];
  /** Сүүлийн 14 хоногт дуусгасан ажил */
  done: OfficeTask[];
}

export const OFFICE_TEAMS = ["Маркетинг", "Софтвер", "Бизнес"] as const;

/** Агент бүрийн хүлээгдэж буй ноорогийн дээд хязгаар (office_log_add функцтэй ижил) */
export const PENDING_LIMIT = 6;

/** Зөвхөн https холбоосыг UI-д идэвхтэй болгоно */
export const safeLink = (u: string | null | undefined) => (u && /^https:\/\//.test(u) ? u : null);
