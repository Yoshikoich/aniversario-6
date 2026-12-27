create table if not exists public.anniversary (
 id integer primary key check (id=1),
 version bigint not null default 0,
 payload jsonb
);
alter table public.anniversary enable row level security;
revoke all on public.anniversary from anon,authenticated;
grant select,update on public.anniversary to service_role;
insert into public.anniversary(id) values(1) on conflict do nothing;
