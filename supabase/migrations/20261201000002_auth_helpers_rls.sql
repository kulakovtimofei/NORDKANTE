-- Auth helpers, profile trigger, denormalisation triggers, Row Level Security.

-- ── Helpers ───────────────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- True for the service-role key (PostgREST) or for direct trusted DB sessions
-- (migrations, seed, SQL editor) which carry no JWT and do not connect as `authenticator`.
-- NOTE: never use current_user here — inside SECURITY DEFINER it is the function owner.
create or replace function public.is_service_role()
returns boolean language sql stable set search_path = '' as $$
  select case
    when nullif(current_setting('request.jwt.claims', true), '') is not null
      then (current_setting('request.jwt.claims', true)::jsonb ->> 'role') = 'service_role'
    else session_user <> 'authenticator'
  end;
$$;

create or replace function public.has_purchased(p_product_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.product_id = p_product_id
      and o.user_id = auth.uid()
      and o.status in ('paid', 'processing', 'shipped', 'delivered')
  );
$$;

-- ── Profile bootstrap ─────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_locale public.locale;
begin
  v_locale := case new.raw_user_meta_data ->> 'locale'
    when 'de' then 'de'::public.locale
    when 'ru' then 'ru'::public.locale
    else 'en'::public.locale end;
  insert into public.profiles (id, full_name, preferred_locale)
  values (new.id, new.raw_user_meta_data ->> 'full_name', v_locale)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins may change roles; nobody may demote themselves.
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role then
    if public.is_service_role() then
      return new;
    end if;
    if not public.is_admin() then
      raise exception 'FORBIDDEN_ROLE_CHANGE' using errcode = '42501';
    end if;
    if old.id = auth.uid() and new.role <> 'admin' then
      raise exception 'CANNOT_DEMOTE_SELF' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ── Rating denormalisation ────────────────────────────────────────────────────
create or replace function public.refresh_product_rating()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_product uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p set
    rating_avg = coalesce((select round(avg(r.rating)::numeric, 2) from public.reviews r
                           where r.product_id = v_product and r.is_approved), 0),
    rating_count = (select count(*) from public.reviews r
                    where r.product_id = v_product and r.is_approved)
  where p.id = v_product;
  return null;
end $$;

create trigger reviews_refresh_rating
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_product_rating();

-- ── RLS ───────────────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','addresses','categories','category_translations','brands','products',
    'product_translations','product_images','product_variants','vat_rates','store_settings',
    'promo_codes','carts','cart_items','wishlists','orders','order_items','order_status_history',
    'stock_movements','reviews','questions','newsletter_subscribers','stock_notifications',
    'bundles','bundle_items','stripe_events','rate_limits','deletion_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    -- Admins can do everything everywhere.
    execute format(
      'create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Public catalog (anon + authenticated): active rows only.
create policy "public read active" on public.categories
  for select to anon, authenticated using (is_active);
create policy "public read" on public.category_translations
  for select to anon, authenticated using (
    exists (select 1 from public.categories c where c.id = category_id and c.is_active));
create policy "public read active" on public.brands
  for select to anon, authenticated using (is_active);
create policy "public read active" on public.products
  for select to anon, authenticated using (is_active);
create policy "public read" on public.product_translations
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public read" on public.product_images
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public read active" on public.product_variants
  for select to anon, authenticated using (
    is_active and exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public read" on public.vat_rates
  for select to anon, authenticated using (true);
create policy "public read active" on public.bundles
  for select to anon, authenticated using (is_active);
create policy "public read" on public.bundle_items
  for select to anon, authenticated using (
    exists (select 1 from public.bundles b where b.id = bundle_id and b.is_active));

-- Settings: readable (contains no secrets; bank details are shown at checkout anyway).
create policy "public read" on public.store_settings
  for select to anon, authenticated using (true);

-- Reviews / questions
create policy "public read approved" on public.reviews
  for select to anon, authenticated using (is_approved);
create policy "own read" on public.reviews
  for select to authenticated using (user_id = auth.uid());
create policy "buyers insert pending" on public.reviews
  for insert to authenticated with check (
    user_id = auth.uid() and not is_approved and public.has_purchased(product_id));
create policy "public read published" on public.questions
  for select to anon, authenticated using (is_published);
create policy "own insert" on public.questions
  for insert to authenticated with check (
    user_id = auth.uid() and not is_published and answer is null);

-- Profiles & addresses
create policy "own read" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "own update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "own all" on public.addresses
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Carts / wishlists: users may READ their own (Realtime, UI). Writes go through server actions.
create policy "own read" on public.carts
  for select to authenticated using (user_id = auth.uid());
create policy "own read" on public.cart_items
  for select to authenticated using (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));
create policy "own read" on public.wishlists
  for select to authenticated using (user_id = auth.uid());

-- Orders: read own only. Never written by clients.
create policy "own read" on public.orders
  for select to authenticated using (user_id = auth.uid());
create policy "own read" on public.order_items
  for select to authenticated using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "own read" on public.order_status_history
  for select to authenticated using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "own read" on public.deletion_requests
  for select to authenticated using (user_id = auth.uid());

-- promo_codes, stock_movements, stripe_events, rate_limits, newsletter_subscribers,
-- stock_notifications: admin-only (policy above) + service role.

-- Column-level hardening: customers must not be able to set their own role via UPDATE.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, preferred_locale) on public.profiles to authenticated;
