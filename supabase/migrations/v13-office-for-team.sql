-- ZUCA Ops v13 — Агентын оффисыг бүх ажилтанд нээх. Supabase → SQL Editor дээр ажиллуулна.
-- ───────────────────────── v13: Агентын оффис — бүх ажилтан харна ─────────────────────────
-- Батлагдсан ажилтан бүр агентуудыг (юу олсон, дараа хийх) харж, агентад даалгавар өгч, өөрийн өгсөн даалгаврын
-- явц, үр дүнг харна. Ноорог ба тайлан (office_logs), агентыг ажиллуулах нь админд хэвээр.
drop policy if exists "office_agents select" on public.office_agents;
create policy "office_agents select" on public.office_agents for select to authenticated using (true);

drop policy if exists "office_tasks select" on public.office_tasks;
drop policy if exists "office_tasks insert" on public.office_tasks;
drop policy if exists "office_tasks update" on public.office_tasks;
drop policy if exists "office_tasks delete" on public.office_tasks;
create policy "office_tasks select" on public.office_tasks for select to authenticated
  using (public.is_leader() or created_by = public.my_profile_id());
create policy "office_tasks insert" on public.office_tasks for insert to authenticated
  with check (by = 'orshikh' and (public.is_leader() or created_by = public.my_profile_id()));
create policy "office_tasks update" on public.office_tasks for update to authenticated
  using (public.is_leader() or created_by = public.my_profile_id())
  with check (public.is_leader() or created_by = public.my_profile_id());
create policy "office_tasks delete" on public.office_tasks for delete to authenticated
  using (status = 'todo' and (public.is_leader() or created_by = public.my_profile_id()));
