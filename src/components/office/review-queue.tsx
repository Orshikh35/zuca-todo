"use client";

import { Check, ChevronDown, ExternalLink, Inbox, Loader2, UserPlus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Card, Empty } from "@/components/ui";
import { isPosterLink } from "@/lib/office/poster";
import { PENDING_LIMIT, safeLink, type OfficeAgentRow, type OfficeLog } from "@/lib/office/team";
import { cn, relativeTime } from "@/lib/utils";

export type ReviewAction = "approve" | "reject" | "task";

const DAY = 86400_000;
const isOld = (l: OfficeLog) => Date.now() - new Date(l.created_at).getTime() > 7 * DAY;

/**
 * Хянах дараалал — агентуудын ноорог таны шийдвэрийг хүлээнэ.
 * Яаралтай нь эхэндээ, нэг дарж шийднэ, олныг сонгоод нэг дор хаана. Татгалзахдаа бичсэн санал агентад очно.
 */
export function ReviewQueue({
  pending,
  agents,
  people,
  filter,
  setFilter,
  onDecide,
}: {
  pending: OfficeLog[];
  agents: OfficeAgentRow[];
  /** Ажил оноож болох ажилтнууд */
  people: { id: string; name: string }[];
  filter: string;
  setFilter: (agent: string) => void;
  onDecide: (ids: string[], action: ReviewAction, feedback?: string, assigneeId?: string) => Promise<void>;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const byAgent = useMemo(() => {
    const m: Record<string, number> = {};
    pending.forEach((l) => (m[l.agent] = (m[l.agent] ?? 0) + 1));
    return m;
  }, [pending]);
  const agentOf = (id: string) => agents.find((a) => a.id === id);
  const list = pending.filter((l) => filter === "all" || (filter === "urgent" ? l.urgent : l.agent === filter));
  const old = pending.filter(isOld);
  const chosen = [...picked].filter((id) => pending.some((l) => l.id === id));

  async function run(ids: string[], action: ReviewAction, feedback?: string, assigneeId?: string) {
    setBusy(ids.length === 1 ? ids[0] : "bulk");
    try {
      await onDecide(ids, action, feedback, assigneeId);
      setPicked((s) => new Set([...s].filter((x) => !ids.includes(x))));
      setRejecting(null);
      setAssigning(null);
      setNote("");
    } finally {
      setBusy(null);
    }
  }
  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (!pending.length) {
    return (
      <Card className="p-6">
        <Empty icon={<Inbox size={28} />} title="Хянах зүйл алга" hint="Агентууд шинэ ноорог бэлдэхэд энд гарч ирнэ" />
      </Card>
    );
  }

  const chip = (id: string, label: string, n: number, hex?: string) => (
    <button
      key={id}
      onClick={() => setFilter(id)}
      className={cn(
        "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition",
        filter === id ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "glass text-zinc-600 hover:text-zinc-900",
      )}
    >
      {hex && <span className="size-2 rounded-full" style={{ background: hex }} />}
      {label}
      <span className="tabular opacity-60">{n}</span>
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {chip("all", "Бүгд", pending.length)}
        {pending.some((l) => l.urgent) && chip("urgent", "Яаралтай", pending.filter((l) => l.urgent).length)}
        {agents.filter((a) => byAgent[a.id]).map((a) => chip(a.id, a.name, byAgent[a.id], a.hex))}
      </div>

      {(chosen.length > 0 || old.length > 0) && (
        <Card className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-sm">
          {chosen.length > 0 ? (
            <>
              <span className="mr-1 font-medium">{chosen.length} сонгосон</span>
              <Button size="sm" variant="primary" disabled={busy === "bulk"} onClick={() => run(chosen, "approve")}>
                {busy === "bulk" ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Зөвшөөрөх
              </Button>
              <Button size="sm" variant="secondary" disabled={busy === "bulk"} onClick={() => run(chosen, "reject", "Хэрэггүй болсон")}>
                <X size={13} /> Татгалзах
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>
                Цуцлах
              </Button>
            </>
          ) : (
            <>
              <span className="text-zinc-600">7 хоногоос удсан {old.length} ноорог байна.</span>
              <Button size="sm" variant="secondary" onClick={() => setPicked(new Set(old.map((l) => l.id)))}>
                Бүгдийг сонгох
              </Button>
            </>
          )}
        </Card>
      )}

      <ul className="space-y-2">
        {list.map((l) => {
          const a = agentOf(l.agent);
          const expanded = open === l.id;
          const link = safeLink(l.link);
          const working = busy === l.id;
          return (
            <li key={l.id}>
              <Card className={cn("p-4", l.urgent && "ring-1 ring-red-400/60")}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={picked.has(l.id)}
                    onChange={() => toggle(l.id)}
                    className="mt-1 size-4 shrink-0 cursor-pointer accent-neutral-900"
                    aria-label={`Сонгох: ${l.title}`}
                  />
                  <div className="min-w-0 flex-1">
                    <button onClick={() => setOpen(expanded ? null : l.id)} className="flex w-full cursor-pointer items-start gap-2 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
                          <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                            <span className="size-2 rounded-full" style={{ background: a?.hex ?? "#a1a1aa" }} />
                            {a?.name ?? l.agent}
                          </span>
                          <span>{relativeTime(l.created_at)}</span>
                          {l.due && <span>· хугацаа {l.due}</span>}
                          {l.urgent && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-semibold text-white">Яаралтай</span>}
                        </span>
                        <span className="mt-0.5 block font-medium">{l.title}</span>
                      </span>
                      <ChevronDown size={18} className={cn("mt-1 shrink-0 text-zinc-400 transition", expanded && "rotate-180")} />
                    </button>

                    <p className={cn("mt-1.5 text-sm break-words text-zinc-600", expanded ? "whitespace-pre-wrap" : "line-clamp-2")}>
                      {expanded ? l.body : (l.body ?? "").replace(/\s+/g, " ").slice(0, 400)}
                    </p>

                    {rejecting === l.id ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                          autoFocus
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && run([l.id], "reject", note)}
                          placeholder="Яагаад? Агент дараа нь үүнийг харгалзана (заавал биш)"
                          className="field h-9 min-w-0 flex-1 rounded-full"
                        />
                        <Button size="sm" variant="danger" disabled={working} onClick={() => run([l.id], "reject", note)}>
                          {working ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />} Татгалзах
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRejecting(null)}>
                          Болих
                        </Button>
                      </div>
                    ) : assigning === l.id ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-zinc-500">Хэнд оноох вэ?</span>
                        {people.map((p) => (
                          <Button key={p.id} size="sm" variant="secondary" disabled={working} onClick={() => run([l.id], "task", undefined, p.id)}>
                            {working ? <Loader2 size={13} className="animate-spin" /> : <UserPlus size={13} />} {p.name}
                          </Button>
                        ))}
                        <Button size="sm" variant="ghost" onClick={() => setAssigning(null)}>
                          Болих
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Button size="sm" variant="primary" disabled={working} onClick={() => run([l.id], "approve")}>
                          {working ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Зөвшөөрөх
                        </Button>
                        <Button size="sm" variant="secondary" disabled={working} onClick={() => (setRejecting(l.id), setNote(""))}>
                          <X size={13} /> Татгалзах
                        </Button>
                        <Button size="sm" variant="secondary" disabled={working} onClick={() => setAssigning(l.id)} title="ZUCA Ops-ийн ажил болгож ажилтанд онооно — зөвхөн тэр хүн оффис дээрээ харна">
                          <UserPlus size={13} /> Хүнд оноох
                        </Button>
                        {link && (
                          <a href={link} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-zinc-500 hover:text-zinc-900">
                            <ExternalLink size={13} /> {isPosterLink(link) ? "Постер (PNG)" : "Холбоос"}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      <p className="px-1 text-xs text-zinc-400">
        Агент бүр дээд тал нь {PENDING_LIMIT} ноорог хүлээлгэнэ. Дүүрсэн агент шинийг нэмэхгүй, байгаагаа шинэчилнэ. 14 хоног шийдэгдээгүй ноорог өөрөө хаагдана.
      </p>
    </div>
  );
}
