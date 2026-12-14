-- ZUCA Ops v15 — 3D оффисын хурлын төлөв. Supabase → SQL Editor дээр ажиллуулна.
-- ───────────────────────── v15: Агентын оффис — хурлын төлөвийг бүх ажилтан харна ─────────────────────────
-- Болд тойм гаргах үед office_docs-д meeting/current бичигдэж, 3D оффист агентууд хурлын өрөөнд цуглана.
drop policy if exists "office_docs select" on public.office_docs;
create policy "office_docs select" on public.office_docs for select to authenticated
  using (public.is_leader() or collection = 'meeting');
