-- CardIQ schema. Never store full card numbers, CVV, passwords or uploaded files.
-- Every user-owned table cascades from auth.users so deleting the account deletes everything.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  assumptions jsonb not null default '{}'::jsonb, -- user-editable point values etc.
  created_at timestamptz not null default now()
);

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  version text not null,
  ai_processing boolean not null,
  accepted_at timestamptz not null default now()
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  issuer text not null,
  product text,
  last4 text not null check (last4 ~ '^[0-9]{4}$'),
  created_at timestamptz not null default now(),
  unique (user_id, issuer, last4)
);

create table public.statements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  card_id uuid not null references public.cards on delete cascade,
  statement_date date not null,
  due_date date not null,
  total_due numeric(14,2) not null,
  min_due numeric(14,2) not null,
  credit_limit numeric(14,2),
  opening numeric(14,2) not null,
  finance numeric(14,2) not null default 0,
  source text not null check (source in ('sample','parsed')),
  reconciled boolean not null,
  user_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (card_id, statement_date)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  statement_id uuid not null references public.statements on delete cascade,
  card_id uuid not null references public.cards on delete cascade,
  date date not null,
  description text not null,
  merchant text,
  amount numeric(14,2) not null, -- positive = debit, negative = credit
  kind text not null check (kind in ('purchase','refund','payment','fee','interest')),
  currency text,
  category text,
  category_source text check (category_source in ('ai','override','fallback'))
);
create index on public.transactions (user_id, date);

create table public.category_overrides (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  merchant text not null,
  category text not null,
  unique (user_id, merchant)
);

create table public.reward_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  card_id uuid not null references public.cards on delete cascade,
  statement_id uuid not null unique references public.statements on delete cascade,
  opening numeric(14,2) not null,
  earned numeric(14,2) not null,
  redeemed numeric(14,2) not null,
  expired numeric(14,2),        -- null = not on statement
  closing numeric(14,2) not null,
  expiring_soon text            -- null = not on statement
);

-- Card rules are DATA, shared by all users, read-only to them.
create table public.card_rules (
  id bigint generated always as identity primary key,
  issuer text not null,
  product text not null,
  category text not null,       -- a category name, or 'default'
  rate_points_per_100 numeric(8,3) not null,
  point_value_rupees numeric(8,4) not null,
  monthly_cap_points numeric(12,2),
  forex_markup_pct numeric(5,2) not null,
  annual_fee numeric(12,2) not null,
  source_url text,
  verified_on date,
  version int not null default 1,
  notes text
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  action text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- Row-level security: users see only their own rows.
alter table public.profiles enable row level security;
create policy own on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['consents','cards','statements','transactions',
                           'category_overrides','reward_entries','audit_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

alter table public.card_rules enable row level security;
create policy read_all on public.card_rules for select to authenticated using (true);

-- Create a profile row for each new user.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users who signed up before this migration ran.
insert into public.profiles (id) select id from auth.users on conflict do nothing;
