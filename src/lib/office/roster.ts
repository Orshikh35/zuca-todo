/**
 * AI оффисын агентууд. Нэр, өнгө нь 3D оффис (claude.ai artifact)-той ижил.
 * Client болон server хоёулаа ашиглана — нууц юм энд бүү нэм.
 */
export type OfficeAgentId = "munkhuu" | "temuulen" | "ganaa" | "saraa" | "naraa" | "bold";

export interface OfficeAgent {
  id: OfficeAgentId;
  name: string;
  role: string;
  hex: string;
  /** UI-д харагдах товч тайлбар */
  does: string;
}

export const OFFICE_AGENTS: OfficeAgent[] = [
  {
    id: "munkhuu",
    name: "Мөнхөө",
    role: "Зуслан хариуцсан менежер",
    hex: "#2a9df4",
    does: "ZUCA-тай ажиллаж буй зуслангуудын мэдээллийн бүрэн байдал, хариуцагч, zuca.mn дээрх үнэлгээг шалгана.",
  },
  {
    id: "temuulen",
    name: "Тэмүүлэн",
    role: "Борлуулалт, түншлэл",
    hex: "#f08a24",
    does: "Зуслангийн pipeline-ийг хянаж, удаан холбогдоогүй, гацсан зуслангуудыг илрүүлнэ.",
  },
  {
    id: "ganaa",
    name: "Ганаа",
    role: "Аналитик, тайлан",
    hex: "#7a4fd6",
    does: "Ээлжийн дүүргэлт, захиалга, багийн гүйцэтгэл, санхүүгийн чиг хандлагыг тоогоор дүгнэнэ.",
  },
  {
    id: "saraa",
    name: "Сараа",
    role: "Маркетингийн менежер",
    hex: "#e0457b",
    does: "Удахгүй эхлэх, дүүргэлт сул ээлжүүдэд сурталчилгааны санал гаргана. Өөрөө нийтлэхгүй.",
  },
  {
    id: "naraa",
    name: "Нараа",
    role: "Харилцагчийн үйлчилгээ",
    hex: "#18a058",
    does: "zuca.mn, имэйлээс ирсэн хүсэлтээс үүссэн ажлууд хариугүй үлдэж байгаа эсэхийг хянана.",
  },
  {
    id: "bold",
    name: "Болд",
    role: "Гүйцэтгэх захирал",
    hex: "#1554d1",
    does: "Багийн ажлын явц, хэтэрсэн, эзэнгүй ажлыг хараад бусад агентын дүгнэлтийг нэгтгэж өглөөний тойм гаргана.",
  },
];

export const officeAgent = (id: string) => OFFICE_AGENTS.find((a) => a.id === id);

/** agent_reports мөр (Supabase) */
export interface AgentReport {
  id: string;
  run_id: string;
  agent: OfficeAgentId;
  run_date: string;
  ok: boolean;
  summary: string;
  findings: { title: string; detail: string; level: "info" | "warn" | "risk" }[];
  metrics: { label: string; value: string }[];
  proposals: OfficeProposal[];
  error: string | null;
  model: string | null;
  created_at: string;
}

export interface OfficeProposal {
  title: string;
  description: string;
  priority: "urgent" | "high" | "medium" | "low";
  assignee_id: string;
  camp_id: string;
  due_in_days: number;
  status?: "open" | "created" | "dismissed";
  task_id?: string;
}
