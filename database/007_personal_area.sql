-- Utility 5.1: SOLO nuove tabelle. Nessuna modifica agli archivi esistenti.
begin;
create table if not exists public.utility_personal_members (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.utility_personal_members enable row level security;
drop policy if exists utility_personal_member_read on public.utility_personal_members;
create policy utility_personal_member_read on public.utility_personal_members
 for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.utility_personal_members from authenticated;
grant select on public.utility_personal_members to authenticated;
revoke all on public.utility_personal_members from anon;

create table if not exists public.utility_personal_programs (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id),
 name text not null check(length(trim(name)) > 0),
 template jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(id, owner_id)
);
create unique index if not exists utility_personal_program_name on public.utility_personal_programs(owner_id,lower(name));
create table if not exists public.utility_personal_sheets (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id),
 program_id uuid not null,
 payload jsonb not null,
 archived boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(program_id,owner_id) references public.utility_personal_programs(id,owner_id)
);
create table if not exists public.utility_personal_deletions (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id),
 program_id uuid not null,
 payload jsonb not null default '{}'::jsonb,
 archived boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(program_id,owner_id) references public.utility_personal_programs(id,owner_id)
);
alter table public.utility_personal_programs enable row level security;
alter table public.utility_personal_sheets enable row level security;
alter table public.utility_personal_deletions enable row level security;
drop policy if exists utility_personal_program_owner on public.utility_personal_programs;
drop policy if exists utility_personal_sheet_owner on public.utility_personal_sheets;
drop policy if exists utility_personal_deletion_owner on public.utility_personal_deletions;
create policy utility_personal_program_owner on public.utility_personal_programs for all to authenticated
 using(owner_id=(select auth.uid()) and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())))
 with check(owner_id=(select auth.uid()) and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())));
create policy utility_personal_sheet_owner on public.utility_personal_sheets for all to authenticated
 using(owner_id=(select auth.uid()) and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())))
 with check(owner_id=(select auth.uid()) and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())));
create policy utility_personal_deletion_owner on public.utility_personal_deletions for all to authenticated
 using(owner_id=(select auth.uid()) and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())))
 with check(owner_id=(select auth.uid()) and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())));
grant select,insert,update,delete on public.utility_personal_programs,public.utility_personal_sheets,public.utility_personal_deletions to authenticated;
revoke all on public.utility_personal_programs,public.utility_personal_sheets,public.utility_personal_deletions from anon;
create index if not exists utility_personal_sheets_program on public.utility_personal_sheets(program_id,archived);
create index if not exists utility_personal_deletions_program on public.utility_personal_deletions(program_id,archived);
commit;

-- DOPO avere creato il tuo utente in Authentication > Users:
-- sostituisci UUID_UTENTE con l'ID del tuo utente ed esegui separatamente:
-- insert into public.utility_personal_members(user_id) values ('UUID_UTENTE') on conflict do nothing;
