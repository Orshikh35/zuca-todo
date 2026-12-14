-- ZUCA Ops v14 — Агентууд хоорондоо ажил дамжуулна. Supabase → SQL Editor дээр ажиллуулна.
-- ───────────────────────── v14: Агентын оффис — хамтын ажиллагаа ─────────────────────────
-- Агент өөр агентад ажил дамжуулахад хэн дамжуулсныг (from_agent) хадгална. /office хуудасны «Хамтын ажиллагаа»
-- хэсэг ба 3D зураглалын шугам үүнээс уншина. Агент хоорондын даалгаврыг бүх ажилтан харна.
alter table public.office_tasks add column if not exists from_agent text references public.office_agents(id);

drop function if exists public.office_task_add(text, text, text);
create or replace function public.office_task_add(p_agent text, p_title text, p_detail text default '', p_from text default null) returns jsonb
language plpgsql set search_path = public as $$
declare v_id text;
begin
  select id into v_id from office_tasks where agent = p_agent and status <> 'done' and lower(title) = lower(p_title) limit 1;
  if v_id is not null then return jsonb_build_object('id', v_id, 'action', 'exists'); end if;
  if (select count(*) from office_tasks where agent = p_agent and status <> 'done' and by = 'agent') >= 5 then
    return jsonb_build_object('error', 'TASKS_FULL');
  end if;
  v_id := office_new_id('t', p_agent);
  insert into office_tasks (id, agent, title, detail, by, from_agent) values (v_id, p_agent, p_title, coalesce(p_detail, ''), 'agent', p_from);
  return jsonb_build_object('id', v_id, 'action', 'created');
end $$;
revoke all on function public.office_task_add(text, text, text, text) from public, anon, authenticated;
grant execute on function public.office_task_add(text, text, text, text) to service_role;

drop policy if exists "office_tasks select" on public.office_tasks;
create policy "office_tasks select" on public.office_tasks for select to authenticated
  using (public.is_leader() or created_by = public.my_profile_id() or by = 'agent');
