-- Ensure active queue positions remain unique under concurrent joins.
create unique index if not exists uq_queue_entries_active_position
  on public.queue_entries(shop_id, position)
  where status in ('waiting', 'called');

-- Restrict public reads to active rows from currently open shops.
drop policy if exists "queue_entries_public_select" on public.queue_entries;
create policy "queue_entries_public_select"
  on public.queue_entries
  for select
  using (
    status in ('waiting', 'called')
    and exists (
      select 1
      from public.shops s
      where s.id = queue_entries.shop_id
        and s.is_open = true
    )
  );
