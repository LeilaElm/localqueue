create extension if not exists pgcrypto;

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  slug text not null unique
    check (slug ~ '^[a-z0-9-]{1,50}$'),
  plan text not null default 'starter'
    check (plan in ('starter', 'pro', 'chain')),
  stripe_customer_id text,
  stripe_subscription_id text,
  is_open boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  duration_minutes int not null default 30 check (duration_minutes > 0 and duration_minutes <= 480),
  is_active boolean not null default true
);

create table if not exists public.queue_entries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  customer_name text not null check (char_length(trim(customer_name)) between 1 and 80),
  customer_phone text,
  position int not null check (position > 0),
  status text not null default 'waiting'
    check (status in ('waiting', 'called', 'done', 'left')),
  joined_at timestamptz not null default now(),
  called_at timestamptz,
  done_at timestamptz
);

create index if not exists idx_shops_owner_id on public.shops(owner_id);
create index if not exists idx_shops_slug on public.shops(slug);
create index if not exists idx_services_shop_id on public.services(shop_id);
create index if not exists idx_queue_entries_shop_status_position
  on public.queue_entries(shop_id, status, position);
create index if not exists idx_queue_entries_shop_joined
  on public.queue_entries(shop_id, joined_at desc);

alter table public.shops enable row level security;
alter table public.services enable row level security;
alter table public.queue_entries enable row level security;

-- shops: owner can fully manage own shops
drop policy if exists "shops_owner_all" on public.shops;
create policy "shops_owner_all"
  on public.shops
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- services: owner can fully manage service rows linked to owned shop
drop policy if exists "services_owner_all" on public.services;
create policy "services_owner_all"
  on public.services
  for all
  using (
    exists (
      select 1
      from public.shops s
      where s.id = services.shop_id
        and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.shops s
      where s.id = services.shop_id
        and s.owner_id = auth.uid()
    )
  );

-- queue_entries: owners can read/update/delete entries for their own shop
drop policy if exists "queue_entries_owner_select" on public.queue_entries;
create policy "queue_entries_owner_select"
  on public.queue_entries
  for select
  using (
    exists (
      select 1
      from public.shops s
      where s.id = queue_entries.shop_id
        and s.owner_id = auth.uid()
    )
  );

drop policy if exists "queue_entries_owner_update" on public.queue_entries;
create policy "queue_entries_owner_update"
  on public.queue_entries
  for update
  using (
    exists (
      select 1
      from public.shops s
      where s.id = queue_entries.shop_id
        and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.shops s
      where s.id = queue_entries.shop_id
        and s.owner_id = auth.uid()
    )
  );

drop policy if exists "queue_entries_owner_delete" on public.queue_entries;
create policy "queue_entries_owner_delete"
  on public.queue_entries
  for delete
  using (
    exists (
      select 1
      from public.shops s
      where s.id = queue_entries.shop_id
        and s.owner_id = auth.uid()
    )
  );

-- queue_entries INSERT: public can join queue without auth
drop policy if exists "queue_entries_public_insert" on public.queue_entries;
create policy "queue_entries_public_insert"
  on public.queue_entries
  for insert
  with check (
    exists (
      select 1
      from public.shops s
      where s.id = queue_entries.shop_id
    )
  );

-- queue_entries SELECT for public client page (/q/[slug]): read current positions
drop policy if exists "queue_entries_public_select" on public.queue_entries;
create policy "queue_entries_public_select"
  on public.queue_entries
  for select
  using (true);
