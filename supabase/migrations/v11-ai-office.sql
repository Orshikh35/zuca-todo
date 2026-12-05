-- ZUCA Ops v11 — AI оффис. Supabase → SQL Editor дээр ажиллуулна (эсвэл schema.sql-ийг бүтнээр нь дахин Run).
-- ───────────────────────── v11: AI оффис — агентуудын өдрийн тайлан ─────────────────────────
-- Өглөө бүр (vercel.json → /api/cron/office) 6 AI агент Supabase-ийн өгөгдлийг уншиж шинжилгээ хийнэ.
-- Агентууд зөвхөн тайлан ба ажлын САНАЛ бичнэ: ажлыг админ «Ажил болгох» дарж үүсгэнэ,
-- гадагш имэйл, мессеж илгээхгүй. Бичих эрх зөвхөн service role-д (cron), уншиж санал батлах нь админд.
create table if not exists public.agent_reports (
  id          uuid primary key default gen_random_uuid(),
  run_id      uuid not null,
  agent       text not null,
  run_date    date not null default current_date,
  ok          boolean not null default true,
  summary     text not null default '',
  findings    jsonb not null default '[]',
  metrics     jsonb not null default '[]',
  proposals   jsonb not null default '[]',
  error       text,
  model       text,
  created_at  timestamptz not null default now()
);
create index if not exists agent_reports_agent_idx on public.agent_reports (agent, created_at desc);
create index if not exists agent_reports_run_idx on public.agent_reports (run_id);

alter table public.agent_reports enable row level security;
drop policy if exists "agent_reports select" on public.agent_reports;
drop policy if exists "agent_reports update" on public.agent_reports;
create policy "agent_reports select" on public.agent_reports for select to authenticated using (public.is_leader());
create policy "agent_reports update" on public.agent_reports for update to authenticated
  using (public.is_leader()) with check (public.is_leader());
grant select, update on public.agent_reports to authenticated;
grant all on public.agent_reports to service_role;

-- schema.sql-ийн төгсгөлийн «approved only» бодлогыг энэ хүснэгтэд нэмнэ
drop policy if exists "approved only" on public.agent_reports;
create policy "approved only" on public.agent_reports as restrictive for all to authenticated
  using ((select public.is_approved())) with check ((select public.is_approved()));
