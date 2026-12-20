begin;
create schema trippie;
set local search_path=trippie,pg_catalog;
create table trips(id uuid primary key, owner_id uuid not null default auth.uid() references auth.users, info jsonb not null, revision bigint not null default 1);
create table trip_members(trip uuid references trips on delete cascade, member uuid references auth.users on delete cascade, primary key(trip,member));
create index on trip_members(member);
create table trip_invites(trip uuid primary key references trips on delete cascade, token uuid unique default gen_random_uuid() not null);
create table places(id text primary key, data jsonb not null);
create table activities(trip uuid references trips on delete cascade,id text,data jsonb not null,primary key(trip,id));
create table expenses(like activities including all, foreign key(trip) references trips on delete cascade);
create table favourites(trip uuid references trips on delete cascade,id text references places,primary key(trip,id));
do $$declare t text;begin
foreach t in array array['trips','trip_members','trip_invites','places','activities','expenses','favourites'] loop
execute format('alter table %I enable row level security',t);
end loop;end$$;
revoke all on all tables in schema trippie from public,anon,authenticated;
grant usage on schema trippie to authenticated;
grant select on all tables in schema trippie to authenticated;
create function can_read(k uuid) returns boolean language sql stable security definer set search_path=trippie,pg_temp as $$
select exists(select from trips where id=k and owner_id=auth.uid()) or exists(select from trip_members where trip=k and member=auth.uid())$$;
create policy visible on trips for select to authenticated using(can_read(id));
create policy visible on trip_members for select to authenticated using(can_read(trip));
create policy visible on trip_invites for select to authenticated using(exists(select from trips where id=trip and owner_id=auth.uid()));
create policy visible on places for select to authenticated using(true);
create policy visible on activities for select to authenticated using(can_read(trip));
create policy visible on expenses for select to authenticated using(can_read(trip));
create policy visible on favourites for select to authenticated using(can_read(trip));
create function manage(op text,k uuid,arg uuid default null,doc jsonb default null,rev bigint default null) returns uuid
language plpgsql security definer set search_path=trippie,pg_temp as $$
declare uid uuid:=auth.uid(); own uuid; ver bigint; result uuid;begin
if uid is null then raise exception 'authentication required'; end if;
if op='join' then
select trip into result from trip_invites where token=arg for update;
if result is null then raise exception 'invalid invitation';end if;
insert into trip_members select result,uid where not exists(select from trips where id=result and owner_id=uid) on conflict do nothing;
return result;end if;
if op='create' then insert into trips(id,owner_id,info) values(k,uid,'{}');end if;
select owner_id,revision into own,ver from trips where id=k for update;
if own is null or not can_read(k) then raise exception 'access denied';end if;
if op in ('create','save') then
if op='save' and rev is distinct from ver then raise exception 'version conflict';end if;
if doc is null or doc->>'start' is null or doc->>'end' is null or (doc->>'end')::date < (doc->>'start')::date then raise exception 'invalid dates';end if;
update trips set info=doc-'activities'-'expenses'-'saved'-'days'-'id'-'lang',revision=ver+1 where id=k;
delete from activities where trip=k;
delete from expenses where trip=k;
delete from favourites where trip=k;
insert into activities select k,v->>'id',v from jsonb_array_elements(doc->'activities') v;
insert into expenses select k,v->>'id',v from jsonb_array_elements(doc->'expenses') v;
insert into favourites select k,v from jsonb_array_elements_text(doc->'saved') v;
elsif own<>uid then raise exception 'owner only';
elsif op='invite' then insert into trip_invites(trip) values(k) on conflict(trip) do update set token=gen_random_uuid() returning token into result;return result;
elsif op='revoke' then delete from trip_invites where trip=k;
delete from trip_members where trip=k and member=arg;
elsif op='delete' then delete from trips where id=k;
else raise exception 'unknown operation';end if;
return k;end$$;
revoke execute on all functions in schema trippie from public,anon;
grant execute on all functions in schema trippie to authenticated;
alter publication supabase_realtime add table trips;
notify pgrst,'reload schema';
commit;
