"use client";

import { ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { Button, Card } from "@/components/ui";
import { dueGroup, parseReport, ubDay } from "@/lib/office/report";
import { OFFICE_TEAMS, type OfficeAgentRow, type OfficeLog, type OfficeTask } from "@/lib/office/team";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Face, Lead, rowBtn } from "./parts";

export interface HumanStat {
  p: Profile;
  open: number;
  overdue: number;
  done7: number;
}

/** Хүний ажлын байдал нэг өгүүлбэрээр */
export function humanLine(h: HumanStat) {
  const done = h.done7 ? `7 хоногт ${h.done7} ажил дуусгасан` : "7 хоногт дууссан ажил алга";
  if (!h.open) return h.done7 ? `${done}: нээлттэй ажил үлдээгүй` : "Одоогоор нээлттэй ажил алга";
  return `${done}: ${h.open} нээлттэй${h.overdue ? `, ${h.overdue} нь хугацаа хэтэрсэн` : ""}`;
}

/** Хэн юу хийсэн — хүн бүр нэг мөр, нэг гол өгүүлбэр. Дарахад дэлгэрэнгүй нээгдэнэ. */
export function TeamReport({
  agents,
  pending,
  tasks,
  humans,
  admin,
  isBusy,
  onAgent,
  onHuman,
  onReview,
}: {
  agents: OfficeAgentRow[];
  pending: OfficeLog[];
  tasks: OfficeTask[];
  humans: HumanStat[];
  admin: boolean;
  isBusy: (id: string) => boolean;
  onAgent: (id: string) => void;
  onHuman: (id: string) => void;
  onReview: () => void;
}) {
  const bold = agents.find((a) => a.id === "bold");
  const brief = useMemo(() => {
    if (!bold?.summary) return null;
    const r = parseReport(bold.summary);
    // Шинэ тайлан: гол өгүүлбэр + 3 зүйл. Хуучин нь шууд 3 зүйл.
    return bold.summary.includes("\n") ? { headline: r.headline, points: r.points } : { headline: "", points: [r.headline, ...r.points] };
  }, [bold]);
  const today = pending.filter((l) => dueGroup(l) === "today").length;

  const row = (key: string, name: string, role: string, busy: boolean, text: string, sub: string, right: React.ReactNode, onClick: () => void) => (
    <li key={key} className="border-t border-line first:border-t-0">
      <button onClick={onClick} className={cn(rowBtn, "grid grid-cols-[36px_minmax(0,1fr)_auto] items-start gap-x-3.5 px-4 py-4 sm:px-6 md:grid-cols-[36px_170px_minmax(0,1fr)_auto] md:gap-x-4")}>
        <Face name={name} busy={busy} />
        <span className="min-w-0 self-center md:self-start md:pt-0.5">
          <span className="block truncate text-[15px] leading-5 font-semibold">{name}</span>
          <span className="block truncate text-[13px] leading-5 text-zinc-500">{role}</span>
        </span>
        <span className="order-last col-span-3 mt-2.5 min-w-0 md:order-none md:col-span-1 md:mt-0 md:pt-0.5">
          <Lead text={text} className="line-clamp-3 text-[15px] leading-[1.45] font-medium text-zinc-900 md:line-clamp-2" />
          {sub && <span className="mt-1 block text-[13px] text-zinc-500">{sub}</span>}
        </span>
        <span className="flex items-center gap-1.5 self-center text-[13px] text-zinc-500 md:self-start md:pt-0.5">
          {right}
          <ChevronRight size={16} className="text-zinc-300" />
        </span>
      </button>
    </li>
  );

  const agentRow = (a: OfficeAgentRow) => {
    const busy = isBusy(a.id);
    const day = a.last_run ? ubDay(a.last_run) : "";
    const done = tasks.filter((t) => t.agent === a.id && t.status === "done" && t.done_at && ubDay(t.done_at) === day).length;
    const made = pending.filter((l) => l.agent === a.id && ubDay(l.created_at) === day).length;
    const waiting = pending.filter((l) => l.agent === a.id).length;
    const sub = busy
      ? "Яг одоо ажиллаж байна"
      : admin && a.last_error
        ? "Сүүлийн ажиллагаа алдаатай дууссан"
        : [made && `${made} шинэ ноорог`, done && `${done} ажил дуусгасан`].filter(Boolean).join(" · ");
    return row(a.id, a.name, a.role, busy, a.summary ? parseReport(a.summary).headline : "Хараахан ажиллаагүй байна", sub, waiting > 0 && <span className="tabular whitespace-nowrap">{waiting} хүлээж байна</span>, () => onAgent(a.id));
  };

  const group = (title: string, rows: React.ReactNode) => (
    <section key={title}>
      <h2 className="mb-2.5 px-1 text-xl font-semibold tracking-tight">{title}</h2>
      <Card className="overflow-hidden">
        <ul>{rows}</ul>
      </Card>
    </section>
  );

  return (
    <div className="space-y-9">
      {(brief || (admin && pending.length > 0)) && (
        <Card className="grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="p-5 sm:p-8">
            <div className="mb-4 text-[13px] font-medium text-zinc-500">Өнөөдөр хамгийн чухал</div>
            {brief?.headline && <p className="mb-5 max-w-[40ch] text-2xl leading-tight font-semibold tracking-tight">{brief.headline}</p>}
            <ol className="max-w-[68ch] space-y-4">
              {brief?.points.slice(0, 3).map((p, i) => (
                <li key={i} className="flex gap-4">
                  <span className="tabular w-4 shrink-0 text-[17px] leading-[1.45] font-semibold text-zinc-400">{i + 1}</span>
                  <Lead text={p} className="text-[17px] leading-[1.45] font-semibold text-zinc-900" />
                </li>
              ))}
            </ol>
          </div>
          {admin && pending.length > 0 && (
            <div className="flex flex-col justify-between gap-6 border-line p-5 max-lg:order-first max-lg:border-b sm:p-8 lg:border-l">
              <div>
                <div className="tabular text-6xl leading-none font-semibold tracking-tight">{pending.length}</div>
                <p className="mt-3 text-[15px] leading-snug">ноорог таны зөвшөөрлийг хүлээж байна</p>
                {today > 0 && <p className="mt-1 text-[15px] leading-snug text-zinc-500">{today} нь өнөөдөр дуусна</p>}
              </div>
              <Button variant="primary" className="h-11 w-full" onClick={onReview}>
                Шийдэж эхлэх
              </Button>
            </div>
          )}
        </Card>
      )}

      {OFFICE_TEAMS.map((team) => {
        const list = agents.filter((a) => a.team === team);
        return list.length ? group(team, list.map(agentRow)) : null;
      })}

      {humans.length > 0 &&
        group(
          admin ? "Багийнхан" : "Миний ажил",
          humans.map((h) => row(h.p.id, h.p.full_name, h.p.job_title ?? "Ажилтан", false, humanLine(h), "", null, () => onHuman(h.p.id))),
        )}
    </div>
  );
}
