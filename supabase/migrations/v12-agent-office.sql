-- ZUCA Ops v12 — Агентын оффис. Supabase → SQL Editor дээр ажиллуулна.
-- ───────────────────────── v12: 12 агентын оффис ZUCA Ops дотор ─────────────────────────
-- Өмнө нь claude.ai artifact-д байсан оффисын өгөгдөл (агент, ноорог/тайлан, даалгавар, анализ) энд хадгалагдана.
-- Агентуудыг ZUCA Ops өөрөө ажиллуулна (өглөө бүрийн cron + «Ажиллуулах» товч) ба доорх office_* функцээр бичнэ; админ /office хуудсанд ноорог батална,
-- даалгавар өгнө. Агент гадагш юу ч илгээхгүй — бүгд ноорог.
-- Чанарын хязгаар өгөгдлийн сангийн түвшинд: агент бүр дээд тал нь 6 хүлээгдэж буй ноорогтой, ижил ref-тэй ноорог
-- давхардахгүй (шинэчлэгдэнэ), 14 хоног шийдэгдээгүй эсвэл хугацаа нь өнгөрсөн ноорог автоматаар хаагдана.

create table if not exists public.office_agents (
  id          text primary key,
  name        text not null,
  role        text not null default '',
  team        text not null default '',
  hex         text not null default '#2F5BEA',
  schedule    text not null default '',
  sort        int  not null default 0,
  status      text not null default 'idle' check (status in ('idle','working')),
  current     text not null default '',
  summary     text not null default '',
  -- Дараагийн удаа хийхээр төлөвлөсөн зүйлс: [{title, why}]
  next        jsonb not null default '[]',
  last_error  text,
  last_run    timestamptz,
  updated_at  timestamptz not null default now()
);

create table if not exists public.office_logs (
  id          text primary key,
  agent       text not null references public.office_agents(id),
  kind        text not null check (kind in ('review','report','note')),
  title       text not null,
  body        text not null default '',
  link        text,
  ref         text,
  status      text check (status in ('pending','approved','rejected','expired')),
  urgent      boolean not null default false,
  due         date,
  feedback    text,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  task_id     uuid references public.tasks(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists office_logs_queue_idx on public.office_logs (status, urgent desc, created_at desc) where kind = 'review';
create index if not exists office_logs_agent_idx on public.office_logs (agent, created_at desc);
create index if not exists office_logs_ref_idx on public.office_logs (agent, ref);

create table if not exists public.office_tasks (
  id          text primary key,
  agent       text not null references public.office_agents(id),
  title       text not null,
  detail      text not null default '',
  status      text not null default 'todo' check (status in ('todo','doing','done')),
  by          text not null default 'agent' check (by in ('orshikh','agent')),
  created_by  uuid references public.profiles(id) on delete set null,
  result      text,
  link        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  done_at     timestamptz
);
create index if not exists office_tasks_agent_idx on public.office_tasks (agent, status);

-- Бусад дундын өгөгдөл: analysis/latest, metrics/<YYYYMMDDHH>, zuca/site, leads, opps, camps, backlog, zucaCamps
create table if not exists public.office_docs (
  collection  text not null,
  id          text not null,
  data        jsonb not null default '{}',
  updated_at  timestamptz not null default now(),
  primary key (collection, id)
);

-- ───────── RLS: зөвхөн админ уншина, ноорог шийднэ, даалгавар өгнө. Агент service/postgres эрхээр бичнэ ─────────
alter table public.office_agents enable row level security;
alter table public.office_logs   enable row level security;
alter table public.office_tasks  enable row level security;
alter table public.office_docs   enable row level security;

do $$
declare t text;
begin
  foreach t in array array['office_agents','office_logs','office_tasks','office_docs'] loop
    execute format('drop policy if exists "%s select" on public.%I', t, t);
    execute format('create policy "%s select" on public.%I for select to authenticated using (public.is_leader())', t, t);
    execute format('drop policy if exists "approved only" on public.%I', t);
    execute format('create policy "approved only" on public.%I as restrictive for all to authenticated using ((select public.is_approved())) with check ((select public.is_approved()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke all on public.%I from authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

drop policy if exists "office_logs update" on public.office_logs;
create policy "office_logs update" on public.office_logs for update to authenticated using (public.is_leader()) with check (public.is_leader());
grant update (status, feedback, reviewed_at, reviewed_by, task_id, urgent, updated_at) on public.office_logs to authenticated;

drop policy if exists "office_tasks insert" on public.office_tasks;
drop policy if exists "office_tasks update" on public.office_tasks;
drop policy if exists "office_tasks delete" on public.office_tasks;
create policy "office_tasks insert" on public.office_tasks for insert to authenticated with check (public.is_leader());
create policy "office_tasks update" on public.office_tasks for update to authenticated using (public.is_leader()) with check (public.is_leader());
create policy "office_tasks delete" on public.office_tasks for delete to authenticated using (public.is_leader() and status = 'todo');
grant insert, update, delete on public.office_tasks to authenticated;

-- ───────── Агентын функцүүд (зөвхөн service_role / postgres дуудна) ─────────
create or replace function public.office_new_id(p_prefix text, p_agent text) returns text
language sql volatile set search_path = public as $$
  select p_prefix || '-' || p_agent || '-' || to_char(now() at time zone 'Asia/Ulaanbaatar', 'YYYYMMDDHH24MI') || '-' || substr(md5(random()::text), 1, 4)
$$;

-- Хуучирсан ноорог хаах, гацсан агентыг суллах
create or replace function public.office_housekeep() returns void
language plpgsql set search_path = public as $$
begin
  update office_logs set status = 'expired', updated_at = now(),
         feedback = coalesce(feedback, 'Автоматаар хаагдсан: хугацаа өнгөрсөн эсвэл 14 хоног шийдэгдээгүй')
   where kind = 'review' and status = 'pending'
     and ((due is not null and due < (now() at time zone 'Asia/Ulaanbaatar')::date) or created_at < now() - interval '14 days');
  update office_agents set status = 'idle', current = '', updated_at = now()
   where status = 'working' and coalesce(last_run, updated_at) < now() - interval '2 hours';
end $$;

-- Ажил эхлэхэд нэг дуудлагаар: миний даалгавар, хүлээгдэж буй ноорог, Оршихын шийдвэр ба санал, дарааллын байдал
create or replace function public.office_brief(p_agent text) returns jsonb
language plpgsql set search_path = public as $$
declare v jsonb;
begin
  perform office_housekeep();
  update office_agents set status = 'working', last_run = now(), updated_at = now() where id = p_agent;
  if not found then return jsonb_build_object('error', 'UNKNOWN_AGENT'); end if;
  select jsonb_build_object(
    'now_ub', to_char(now() at time zone 'Asia/Ulaanbaatar', 'YYYY-MM-DD HH24:MI Dy'),
    'me', (select to_jsonb(a) from office_agents a where a.id = p_agent),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'detail', detail, 'status', status, 'by', by, 'created_at', created_at) order by (by = 'orshikh') desc, created_at)
                         from office_tasks where agent = p_agent and status <> 'done'), '[]'),
    'my_pending', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'ref', ref, 'urgent', urgent, 'due', due, 'created_at', created_at) order by created_at)
                              from office_logs where agent = p_agent and kind = 'review' and status = 'pending'), '[]'),
    'pending_limit', 6,
    'decisions', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'ref', ref, 'status', status, 'feedback', feedback, 'reviewed_at', reviewed_at) order by reviewed_at desc)
                             from (select * from office_logs where agent = p_agent and kind = 'review' and status in ('approved','rejected') and reviewed_at > now() - interval '21 days' order by reviewed_at desc limit 15) d), '[]'),
    'my_last_reports', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'ref', ref, 'created_at', created_at) order by created_at desc)
                                   from (select * from office_logs where agent = p_agent and kind in ('report','note') order by created_at desc limit 5) r), '[]'),
    'queue', (select jsonb_build_object('pending_total', count(*) filter (where status = 'pending'),
                                        'decided_7d', count(*) filter (where status in ('approved','rejected') and reviewed_at > now() - interval '7 days'))
                from office_logs where kind = 'review')
  ) into v;
  return v;
end $$;

-- Ноорог/тайлан/тэмдэглэл бичих. Давхардал ба дарааллын хязгаарыг энд шалгана.
create or replace function public.office_log_add(
  p_agent text, p_kind text, p_title text, p_body text,
  p_ref text default null, p_link text default null, p_urgent boolean default false, p_due date default null
) returns jsonb
language plpgsql set search_path = public as $$
declare v_id text; v_n int;
begin
  if p_link is not null and p_link !~ '^https://' then p_link := null; end if;
  if length(p_body) > 200000 then return jsonb_build_object('error', 'BODY_TOO_LARGE'); end if;
  if p_kind = 'review' then
    if p_ref is not null then
      select id into v_id from office_logs where agent = p_agent and kind = 'review' and ref = p_ref and status = 'pending' limit 1;
      if v_id is not null then
        update office_logs set title = p_title, body = p_body, link = coalesce(p_link, link), urgent = p_urgent, due = coalesce(p_due, due), updated_at = now() where id = v_id;
        return jsonb_build_object('id', v_id, 'action', 'updated');
      end if;
      -- Орших аль хэдийн шийдсэн ref-ийг дахин оруулахгүй
      select id into v_id from office_logs where agent = p_agent and kind = 'review' and ref = p_ref and status in ('approved','rejected') and reviewed_at > now() - interval '30 days' limit 1;
      if v_id is not null then return jsonb_build_object('error', 'ALREADY_DECIDED', 'id', v_id); end if;
    end if;
    select count(*) into v_n from office_logs where agent = p_agent and kind = 'review' and status = 'pending';
    if v_n >= 6 then
      return jsonb_build_object('error', 'QUEUE_FULL', 'pending', v_n,
        'hint', 'Шинэ ноорог нэмэхгүй. Байгаа ноорогоо ижил ref-ээр шинэчил, эсвэл энэ удаа алгас.');
    end if;
  elsif p_ref is not null then
    -- Нэг өдөрт ижил ref-тэй тайлан/тэмдэглэл нэг л байна
    select id into v_id from office_logs where agent = p_agent and kind = p_kind and ref = p_ref
       and (created_at at time zone 'Asia/Ulaanbaatar')::date = (now() at time zone 'Asia/Ulaanbaatar')::date limit 1;
    if v_id is not null then
      update office_logs set title = p_title, body = p_body, link = coalesce(p_link, link), updated_at = now() where id = v_id;
      return jsonb_build_object('id', v_id, 'action', 'updated');
    end if;
  end if;
  v_id := office_new_id('l', p_agent);
  insert into office_logs (id, agent, kind, title, body, link, ref, status, urgent, due)
  values (v_id, p_agent, p_kind, p_title, p_body, p_link, p_ref, case when p_kind = 'review' then 'pending' end, p_urgent, p_due);
  return jsonb_build_object('id', v_id, 'action', 'created');
end $$;

-- Ажил дуусахад: төлөв, товч дүгнэлт
create or replace function public.office_agent_done(p_agent text, p_summary text, p_next jsonb default null) returns void
language sql set search_path = public as $$
  update office_agents set status = 'idle', current = '', summary = p_summary, next = coalesce(p_next, next), last_error = null,
         last_run = now(), updated_at = now() where id = p_agent
$$;
create or replace function public.office_agent_failed(p_agent text, p_error text) returns void
language sql set search_path = public as $$
  update office_agents set status = 'idle', current = '', last_error = left(p_error, 500), last_run = now(), updated_at = now() where id = p_agent
$$;
create or replace function public.office_agent_working(p_agent text, p_current text) returns void
language sql set search_path = public as $$
  update office_agents set status = 'working', current = p_current, last_run = now(), updated_at = now() where id = p_agent
$$;

-- Агент өөр агентад (эсвэл өөртөө) даалгавар өгөх: нэг агентад агентаас ирсэн нээлттэй даалгавар дээд тал нь 5
create or replace function public.office_task_add(p_agent text, p_title text, p_detail text default '') returns jsonb
language plpgsql set search_path = public as $$
declare v_id text;
begin
  select id into v_id from office_tasks where agent = p_agent and status <> 'done' and lower(title) = lower(p_title) limit 1;
  if v_id is not null then return jsonb_build_object('id', v_id, 'action', 'exists'); end if;
  if (select count(*) from office_tasks where agent = p_agent and status <> 'done' and by = 'agent') >= 5 then
    return jsonb_build_object('error', 'TASKS_FULL');
  end if;
  v_id := office_new_id('t', p_agent);
  insert into office_tasks (id, agent, title, detail, by) values (v_id, p_agent, p_title, coalesce(p_detail, ''), 'agent');
  return jsonb_build_object('id', v_id, 'action', 'created');
end $$;

create or replace function public.office_task_set(p_id text, p_status text, p_result text default null, p_link text default null) returns void
language sql set search_path = public as $$
  update office_tasks set status = p_status, result = coalesce(p_result, result),
         link = case when p_link ~ '^https://' then p_link else link end,
         done_at = case when p_status = 'done' then now() else null end, updated_at = now()
   where id = p_id
$$;

create or replace function public.office_doc_set(p_collection text, p_id text, p_data jsonb) returns void
language sql set search_path = public as $$
  insert into office_docs (collection, id, data) values (p_collection, p_id, p_data)
  on conflict (collection, id) do update set data = excluded.data, updated_at = now()
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'office_new_id(text,text)', 'office_housekeep()', 'office_brief(text)',
    'office_log_add(text,text,text,text,text,text,boolean,date)', 'office_agent_done(text,text,jsonb)', 'office_agent_failed(text,text)',
    'office_agent_working(text,text)', 'office_task_add(text,text,text)', 'office_task_set(text,text,text,text)',
    'office_doc_set(text,text,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ───────── 12 агент, 3 хэлтэс ─────────
insert into public.office_agents (id, name, role, team, hex, schedule, sort) values
  ('saraa',    'Сараа',    'Маркетингийн менежер',       'Маркетинг', '#e0457b', 'Өдөр бүр 06:00',  1),
  ('enkhjin',  'Энхжин',   'Контент дизайнер',           'Маркетинг', '#f2a516', 'Өдөр бүр 06:00',  2),
  ('khulan',   'Хулан',    'PR, хөрөнгө оруулалт',       'Маркетинг', '#c2410c', 'Өдөр бүр 06:00',  3),
  ('tuguldur', 'Төгөлдөр', 'Бүтээгдэхүүний менежер',     'Софтвер',   '#0d9488', 'Өдөр бүр 06:00',  4),
  ('anu',      'Ану',      'UI/UX дизайнер',             'Софтвер',   '#db2777', 'Өдөр бүр 06:00',  5),
  ('bataa',    'Батаа',    'Frontend хөгжүүлэгч',        'Софтвер',   '#4f46e5', 'Өдөр бүр 06:00',  6),
  ('terguun',  'Тэргүүн',  'Backend хөгжүүлэгч, хяналт', 'Софтвер',   '#475569', 'Өдөр бүр 06:00',  7),
  ('bold',     'Болд',     'Гүйцэтгэх захирал',          'Бизнес',    '#2F5BEA', 'Өдөр бүр 06:00',  8),
  ('ganaa',    'Ганаа',    'Аналитик, тайлан',           'Бизнес',    '#7a4fd6', 'Өдөр бүр 06:00',  9),
  ('temuulen', 'Тэмүүлэн', 'Борлуулалт, түншлэл',        'Бизнес',    '#F08A2C', 'Өдөр бүр 06:00', 10),
  ('munkhuu',  'Мөнхөө',   'Зуслан хариуцсан менежер',   'Бизнес',    '#2a9df4', 'Өдөр бүр 06:00', 11),
  ('naraa',    'Нараа',    'Харилцагчийн үйлчилгээ',     'Бизнес',    '#18a058', 'Өдөр бүр 06:00', 12)
on conflict (id) do update set name = excluded.name, role = excluded.role, team = excluded.team, hex = excluded.hex,
  schedule = excluded.schedule, sort = excluded.sort;
