begin;
alter table public.records disable row level security;
grant truncate, references, trigger on public.records to anon, authenticated;
commit;
