-- Storage buckets, Realtime publication, scheduled cleanup. Guarded so the file also runs
-- on plain Postgres (CI) where Supabase schemas/extensions may be absent.

-- ── Storage ───────────────────────────────────────────────────────────────────
do $$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage schema not present — skipping buckets';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
    ('product-images', 'product-images', true, 5242880,
      array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
    ('category-images', 'category-images', true, 5242880,
      array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
    ('product-models', 'product-models', true, 20971520,
      array['model/gltf-binary', 'application/octet-stream'])
  on conflict (id) do nothing;

  -- Public read is implied by public buckets; writes are admin-only.
  execute $p$create policy "admin write product media" on storage.objects for insert to authenticated
    with check (bucket_id in ('product-images','category-images','product-models') and public.is_admin())$p$;
  execute $p$create policy "admin update product media" on storage.objects for update to authenticated
    using (bucket_id in ('product-images','category-images','product-models') and public.is_admin())$p$;
  execute $p$create policy "admin delete product media" on storage.objects for delete to authenticated
    using (bucket_id in ('product-images','category-images','product-models') and public.is_admin())$p$;
end $$;

-- ── Realtime ──────────────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise notice 'supabase_realtime publication not present — skipping';
    return;
  end if;
  alter publication supabase_realtime add table public.product_variants, public.orders;
end $$;

-- ── Scheduled cleanup of expired pending-payment orders (pg_cron) ─────────────
-- Also exposed as /api/cron/expire-orders for Vercel Cron (belt and braces).
do $$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise notice 'pg_cron not available — use the Vercel cron route instead';
    return;
  end if;
  create extension if not exists pg_cron;
  perform cron.schedule('expire-pending-orders', '*/5 * * * *',
    'select public.expire_pending_orders()');
  perform cron.schedule('purge-old-carts', '17 3 * * *',
    $c$delete from public.carts where user_id is null and expires_at < now()$c$);
end $$;
