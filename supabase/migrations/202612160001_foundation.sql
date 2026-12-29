create extension if not exists pgcrypto;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  financial_year_start_month smallint not null check (financial_year_start_month between 1 and 12),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (id, currency)
);

create table public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id),
  unique (user_id)
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 100),
  kind text not null check (kind in ('cash', 'bank')),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  opening_balance numeric(18,2) not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (id, company_id),
  foreign key (company_id, currency) references public.companies(id, currency)
);

create table public.audit_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  previous_values jsonb,
  new_values jsonb not null,
  created_at timestamptz not null default now()
);

create index accounts_company_created_idx on public.accounts(company_id, created_at);
create index audit_entries_company_created_idx on public.audit_entries(company_id, created_at desc);

create function public.is_company_member(target_company_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.company_members m
    where m.company_id = target_company_id and m.user_id = auth.uid()
  );
$$;

create function public.is_company_creator(target_company_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.companies c
    where c.id = target_company_id and c.created_by = auth.uid()
  );
$$;

revoke all on function public.is_company_member(uuid) from public;
revoke all on function public.is_company_creator(uuid) from public;
grant execute on function public.is_company_member(uuid), public.is_company_creator(uuid) to authenticated;

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.accounts enable row level security;
alter table public.audit_entries enable row level security;

create policy "members can read their companies" on public.companies
  for select to authenticated using (
    created_by = auth.uid() or public.is_company_member(id)
  );
create policy "users can create companies" on public.companies
  for insert to authenticated with check (created_by = auth.uid());
create policy "members can read memberships" on public.company_members
  for select to authenticated using (user_id = auth.uid());
create policy "users can create their owner membership" on public.company_members
  for insert to authenticated with check (
    user_id = auth.uid() and role = 'owner' and public.is_company_creator(company_id)
  );
create policy "members can read accounts" on public.accounts
  for select to authenticated using (public.is_company_member(company_id));
create policy "members can read audit entries" on public.audit_entries
  for select to authenticated using (public.is_company_member(company_id));

grant select, insert on public.companies, public.company_members to authenticated;
grant select on public.accounts, public.audit_entries to authenticated;

