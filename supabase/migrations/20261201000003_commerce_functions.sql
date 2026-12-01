-- Transactional business functions. All SECURITY DEFINER with empty search_path.
-- Error contract: RAISE EXCEPTION '<CODE>' [USING DETAIL = '<json>'] — the app maps codes to translated messages.

-- ── Pricing primitives (mirror of lib/pricing) ────────────────────────────────
-- Catalog prices are gross at the home-country VAT rate. For another EU destination the
-- unit price is re-grossed: round(base * (100 + dest) / (100 + home)).
create or replace function public.price_for_country(p_base int, p_home_rate numeric, p_dest_rate numeric)
returns int language sql immutable set search_path = '' as $$
  select case
    when p_dest_rate is null or p_home_rate is null or p_dest_rate = p_home_rate then p_base
    else round(p_base::numeric * (100 + p_dest_rate) / (100 + p_home_rate))::int
  end;
$$;

-- Returns null when the promo is usable, else an error code.
create or replace function public.promo_error(p public.promo_codes, p_subtotal int)
returns text language sql stable set search_path = '' as $$
  select case
    when p.id is null then 'INVALID'
    when not p.is_active then 'INVALID'
    when p.starts_at is not null and now() < p.starts_at then 'NOT_STARTED'
    when p.ends_at is not null and now() > p.ends_at then 'EXPIRED'
    when p.usage_limit is not null and p.used_count >= p.usage_limit then 'USAGE_LIMIT'
    when p_subtotal < p.min_order_amount then 'MIN_NOT_REACHED'
    else null
  end;
$$;

create or replace function public.promo_discount(p public.promo_codes, p_subtotal int)
returns int language sql immutable set search_path = '' as $$
  select case p.type
    when 'percent' then round(p_subtotal::numeric * p.value / 100)::int
    when 'fixed' then least(p.value, p_subtotal)
    else 0
  end;
$$;

-- Public, read-only promo check (never lists codes).
create or replace function public.validate_promo(p_code text, p_subtotal int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v public.promo_codes; v_err text;
begin
  select * into v from public.promo_codes where lower(code) = lower(trim(p_code));
  v_err := public.promo_error(v, p_subtotal);
  if v_err is not null then
    return jsonb_build_object('valid', false, 'error', v_err,
      'min_order_amount', case when v_err = 'MIN_NOT_REACHED' then v.min_order_amount end);
  end if;
  return jsonb_build_object('valid', true, 'code', v.code, 'type', v.type, 'value', v.value,
    'discount', public.promo_discount(v, p_subtotal));
end $$;

-- ── Stock ─────────────────────────────────────────────────────────────────────
create or replace function public.restock_variant(
  p_variant_id uuid, p_delta int, p_reason public.stock_reason default 'restock', p_note text default null)
returns int language plpgsql security definer set search_path = '' as $$
declare v_new int;
begin
  if not (public.is_admin() or public.is_service_role()) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_delta = 0 then
    select stock_quantity into v_new from public.product_variants where id = p_variant_id;
    return v_new;
  end if;
  if p_reason = 'order' then
    raise exception 'INVALID_REASON';
  end if;
  update public.product_variants set stock_quantity = stock_quantity + p_delta
   where id = p_variant_id and stock_quantity + p_delta >= 0
   returning stock_quantity into v_new;
  if not found then
    if not exists (select 1 from public.product_variants where id = p_variant_id) then
      raise exception 'VARIANT_NOT_FOUND';
    end if;
    raise exception 'NEGATIVE_STOCK';
  end if;
  insert into public.stock_movements (variant_id, delta, reason, admin_id, note)
  values (p_variant_id, p_delta, p_reason, auth.uid(), p_note);
  return v_new;
end $$;

create or replace function public.admin_set_stock(
  p_variant_id uuid, p_quantity int, p_reason public.stock_reason default 'manual_adjustment', p_note text default null)
returns int language plpgsql security definer set search_path = '' as $$
declare v_cur int;
begin
  if p_quantity < 0 then raise exception 'NEGATIVE_STOCK'; end if;
  select stock_quantity into v_cur from public.product_variants where id = p_variant_id for update;
  if not found then raise exception 'VARIANT_NOT_FOUND'; end if;
  return public.restock_variant(p_variant_id, p_quantity - v_cur, p_reason, p_note);
end $$;

-- ── Orders ────────────────────────────────────────────────────────────────────
create or replace function public.place_order(p_cart_id uuid, p_checkout jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s public.store_settings;
  v_cart public.carts;
  v_promo public.promo_codes;
  v_country text := upper(p_checkout -> 'shipping_address' ->> 'country');
  v_locale public.locale := coalesce(nullif(p_checkout ->> 'locale', ''), 'en')::public.locale;
  v_method public.payment_method := (p_checkout ->> 'payment_method')::public.payment_method;
  v_ship public.shipping_method := coalesce(nullif(p_checkout ->> 'shipping_method', ''), 'standard')::public.shipping_method;
  v_email text := lower(trim(p_checkout ->> 'email'));
  v_user uuid := nullif(p_checkout ->> 'user_id', '')::uuid;
  v_home_rate numeric; v_dest_rate numeric;
  v_errors jsonb := '[]'::jsonb;
  v_subtotal int := 0; v_discount int := 0; v_shipping int := 0; v_grand int; v_tax int;
  v_code text := nullif(trim(p_checkout ->> 'promo_code'), '');
  v_err text;
  v_order_id uuid; v_number text; v_token text;
  v_status public.order_status;
  r record;
begin
  if not public.is_service_role() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'INVALID_EMAIL';
  end if;

  select * into s from public.store_settings where id;
  if v_method is null or not (v_method = any (s.enabled_payment_methods)) then
    raise exception 'PAYMENT_METHOD_DISABLED';
  end if;
  if v_country is null
     or (cardinality(s.shipping_countries) > 0 and not (v_country = any (s.shipping_countries::text[]))) then
    raise exception 'UNSUPPORTED_COUNTRY';
  end if;
  select rate into v_home_rate from public.vat_rates where country = s.home_country;
  select rate into v_dest_rate from public.vat_rates where country = v_country;
  if v_dest_rate is null then raise exception 'UNSUPPORTED_COUNTRY'; end if;

  select * into v_cart from public.carts where id = p_cart_id for update;
  if not found then raise exception 'CART_NOT_FOUND'; end if;

  -- Lock variants in a stable order (deadlock-safe) and validate.
  for r in
    select ci.variant_id, ci.quantity, v.stock_quantity, v.is_active and p.is_active as available, v.sku
    from public.cart_items ci
    join public.product_variants v on v.id = ci.variant_id
    join public.products p on p.id = v.product_id
    where ci.cart_id = p_cart_id
    order by ci.variant_id
    for update of v
  loop
    if not r.available then
      v_errors := v_errors || jsonb_build_object('variant_id', r.variant_id, 'sku', r.sku,
        'code', 'UNAVAILABLE', 'available', 0, 'requested', r.quantity);
    elsif r.quantity > r.stock_quantity then
      v_errors := v_errors || jsonb_build_object('variant_id', r.variant_id, 'sku', r.sku,
        'code', 'INSUFFICIENT_STOCK', 'available', r.stock_quantity, 'requested', r.quantity);
    end if;
  end loop;

  if not exists (select 1 from public.cart_items where cart_id = p_cart_id) then
    raise exception 'CART_EMPTY';
  end if;
  if jsonb_array_length(v_errors) > 0 then
    raise exception 'INSUFFICIENT_STOCK' using detail = v_errors::text;
  end if;

  -- Lines at destination-country prices.
  create temp table _lines on commit drop as
  select ci.variant_id, v.product_id, ci.quantity, v.sku, v.color_key, v.size,
         public.price_for_country(coalesce(v.price_override, p.base_price), v_home_rate, v_dest_rate) as unit_price,
         coalesce(
           (select t.name from public.product_translations t where t.product_id = p.id and t.locale = v_locale),
           (select t.name from public.product_translations t where t.product_id = p.id and t.locale = 'en'),
           p.slug) as name,
         (select i.url from public.product_images i where i.product_id = p.id order by i.sort_order limit 1) as image_url
  from public.cart_items ci
  join public.product_variants v on v.id = ci.variant_id
  join public.products p on p.id = v.product_id
  where ci.cart_id = p_cart_id;

  select coalesce(sum(unit_price * quantity), 0) into v_subtotal from _lines;

  -- Promo
  if v_code is null and v_cart.promo_code_id is not null then
    select code into v_code from public.promo_codes where id = v_cart.promo_code_id;
  end if;
  if v_code is not null then
    select * into v_promo from public.promo_codes where lower(code) = lower(v_code) for update;
    v_err := public.promo_error(v_promo, v_subtotal);
    if v_err is not null then
      raise exception 'PROMO_%', v_err;
    end if;
    v_discount := public.promo_discount(v_promo, v_subtotal);
  end if;

  -- Shipping
  if v_ship = 'express' then
    v_shipping := s.express_shipping_rate;
  elsif (v_promo.id is not null and v_promo.type = 'free_shipping')
     or (v_subtotal - v_discount) >= s.free_shipping_threshold then
    v_shipping := 0;
  else
    v_shipping := s.flat_shipping_rate;
  end if;

  v_grand := v_subtotal - v_discount + v_shipping;
  v_tax := v_grand - round(v_grand::numeric * 100 / (100 + v_dest_rate))::int;

  v_number := 'NK-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 6, '0');
  v_status := case when v_method = 'stripe' then 'pending_payment' else 'processing' end;

  insert into public.orders (
    order_number, user_id, email, status, payment_method, payment_status, shipping_method,
    locale, subtotal, discount_total, shipping_total, tax_total, tax_rate, grand_total,
    shipping_address, billing_address, promo_code, promo_code_id, customer_note, expires_at)
  values (
    v_number, v_user, v_email, v_status, v_method, 'pending', v_ship,
    v_locale, v_subtotal, v_discount, v_shipping, v_tax, v_dest_rate, v_grand,
    p_checkout -> 'shipping_address',
    coalesce(p_checkout -> 'billing_address', p_checkout -> 'shipping_address'),
    v_promo.code, v_promo.id, left(p_checkout ->> 'customer_note', 2000),
    case when v_method = 'stripe' then now() + interval '30 minutes' end)
  returning id, access_token into v_order_id, v_token;

  insert into public.order_items (order_id, product_id, variant_id, product_name_snapshot, sku_snapshot,
    variant_label_snapshot, image_url_snapshot, unit_price, quantity, line_total)
  select v_order_id, product_id, variant_id, name, sku,
         nullif(concat_ws(' / ', color_key, size), ''), image_url, unit_price, quantity, unit_price * quantity
  from _lines;

  update public.product_variants v set stock_quantity = v.stock_quantity - l.quantity
  from _lines l where v.id = l.variant_id;

  insert into public.stock_movements (variant_id, delta, reason, order_id)
  select variant_id, -quantity, 'order', v_order_id from _lines;

  update public.products p set sold_count = p.sold_count + x.q
  from (select product_id, sum(quantity)::int q from _lines group by product_id) x
  where p.id = x.product_id;

  if v_promo.id is not null then
    update public.promo_codes set used_count = used_count + 1 where id = v_promo.id;
  end if;

  insert into public.order_status_history (order_id, from_status, to_status, note)
  values (v_order_id, null, v_status, 'order placed');

  delete from public.cart_items where cart_id = p_cart_id;
  update public.carts set promo_code_id = null where id = p_cart_id;

  return jsonb_build_object('order_id', v_order_id, 'order_number', v_number,
    'access_token', v_token, 'grand_total', v_grand, 'status', v_status);
end $$;

create or replace function public.cancel_order(p_order_id uuid, p_reason text default null)
returns public.order_status language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  if not (public.is_admin() or public.is_service_role()) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select * into v from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v.status in ('cancelled', 'refunded') then return v.status; end if; -- idempotent
  if v.status in ('shipped', 'delivered') then raise exception 'CANNOT_CANCEL'; end if;

  -- Return stock (lock variants in stable order).
  perform 1 from public.product_variants
   where id in (select variant_id from public.order_items where order_id = p_order_id)
   order by id for update;
  update public.product_variants pv set stock_quantity = pv.stock_quantity + x.q
  from (select variant_id, sum(quantity)::int q from public.order_items
        where order_id = p_order_id and variant_id is not null group by variant_id) x
  where pv.id = x.variant_id;
  insert into public.stock_movements (variant_id, delta, reason, order_id, admin_id, note)
  select variant_id, sum(quantity)::int, 'order_cancelled', p_order_id, auth.uid(), p_reason
  from public.order_items where order_id = p_order_id and variant_id is not null
  group by variant_id;
  update public.products p set sold_count = greatest(p.sold_count - x.q, 0)
  from (select product_id, sum(quantity)::int q from public.order_items
        where order_id = p_order_id and product_id is not null group by product_id) x
  where p.id = x.product_id;

  if v.promo_code_id is not null then
    update public.promo_codes set used_count = greatest(used_count - 1, 0) where id = v.promo_code_id;
  end if;

  update public.orders set status = 'cancelled',
    payment_status = case when payment_status = 'paid' then 'paid'::public.payment_status else 'failed'::public.payment_status end
  where id = p_order_id;
  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (p_order_id, v.status, 'cancelled', auth.uid(), p_reason);
  return 'cancelled';
end $$;

-- Allowed manual transitions (cancellation always goes through cancel_order()).
create or replace function public.order_transition_allowed(p_from public.order_status, p_to public.order_status)
returns boolean language sql immutable set search_path = '' as $$
  select (p_from, p_to) in (
    ('pending_payment'::public.order_status, 'paid'::public.order_status),
    ('paid', 'processing'), ('paid', 'refunded'),
    ('processing', 'shipped'),
    ('shipped', 'delivered'),
    ('delivered', 'refunded'));
$$;

create or replace function public.set_order_status(p_order_id uuid, p_to public.order_status, p_note text default null)
returns public.order_status language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  if not (public.is_admin() or public.is_service_role()) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_to = 'cancelled' then return public.cancel_order(p_order_id, p_note); end if;
  select * into v from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v.status = p_to then return p_to; end if;
  if not public.order_transition_allowed(v.status, p_to) then
    raise exception 'INVALID_TRANSITION' using detail = format('%s -> %s', v.status, p_to);
  end if;
  update public.orders set status = p_to,
    payment_status = case
      when p_to = 'paid' then 'paid'::public.payment_status
      when p_to = 'refunded' then 'refunded'::public.payment_status
      when p_to = 'delivered' and payment_method = 'cash_on_delivery' then 'paid'::public.payment_status
      else payment_status end,
    expires_at = case when p_to = 'paid' then null else expires_at end
  where id = p_order_id;
  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (p_order_id, v.status, p_to, auth.uid(), p_note);
  return p_to;
end $$;

-- Admin: mark a bank-transfer / COD order as paid without changing fulfilment status.
create or replace function public.mark_payment_received(p_order_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_admin() or public.is_service_role()) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.orders set payment_status = 'paid' where id = p_order_id and status <> 'cancelled';
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  select id, status, status, auth.uid(), coalesce(p_note, 'payment received') from public.orders where id = p_order_id;
end $$;

-- Cancels unpaid online-payment orders whose reservation expired. Returns count.
create or replace function public.expire_pending_orders()
returns int language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  if not public.is_service_role() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  for r in select id from public.orders
           where status = 'pending_payment' and expires_at < now()
           order by created_at for update skip locked loop
    perform public.cancel_order(r.id, 'payment window expired');
    n := n + 1;
  end loop;
  return n;
end $$;

-- ── Carts ─────────────────────────────────────────────────────────────────────
-- Merge a guest cart into the user's cart: sum quantities, cap by current stock.
create or replace function public.merge_carts(p_session_token text, p_user_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_guest public.carts; v_user_cart uuid;
begin
  if not public.is_service_role() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;

  insert into public.carts (user_id) values (p_user_id)
  on conflict (user_id) where user_id is not null do update set updated_at = now()
  returning id into v_user_cart;

  select * into v_guest from public.carts
   where session_token = p_session_token and user_id is null for update;
  if not found then return v_user_cart; end if;

  insert into public.cart_items as ci (cart_id, variant_id, quantity, unit_price_seen)
  select v_user_cart, g.variant_id, least(g.quantity, v.stock_quantity), g.unit_price_seen
  from public.cart_items g join public.product_variants v on v.id = g.variant_id
  where g.cart_id = v_guest.id and v.stock_quantity > 0 and v.is_active
  on conflict (cart_id, variant_id) do update
    set quantity = least(ci.quantity + excluded.quantity,
      (select stock_quantity from public.product_variants where id = excluded.variant_id));

  -- Remove any rows that ended up at 0 because stock is gone.
  delete from public.cart_items where cart_id = v_user_cart and quantity <= 0;

  update public.carts set promo_code_id = coalesce(
    (select promo_code_id from public.carts where id = v_user_cart), v_guest.promo_code_id)
  where id = v_user_cart;

  -- Wishlist merge rides along.
  insert into public.wishlists (user_id, product_id)
  select p_user_id, product_id from public.wishlists where session_token = p_session_token
  on conflict do nothing;
  delete from public.wishlists where session_token = p_session_token;

  delete from public.carts where id = v_guest.id;
  return v_user_cart;
end $$;

-- ── Rate limiting (fixed window, shared across serverless instances) ─────────
create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_window timestamptz; v_count int;
begin
  if not public.is_service_role() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits as rl (key, window_start, count) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = rl.count + 1
  returning count into v_count;
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_count <= p_max;
end $$;

-- ── Function privileges ───────────────────────────────────────────────────────
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.is_admin(), public.has_purchased(uuid), public.validate_promo(text, int),
  public.price_for_country(int, numeric, numeric)
  to anon, authenticated;
grant execute on function
  public.restock_variant(uuid, int, public.stock_reason, text),
  public.admin_set_stock(uuid, int, public.stock_reason, text),
  public.cancel_order(uuid, text),
  public.set_order_status(uuid, public.order_status, text),
  public.mark_payment_received(uuid, text)
  to authenticated; -- each checks is_admin() internally
grant execute on all functions in schema public to service_role;
-- Policies call these helpers as the querying role:
grant execute on function public.is_service_role() to anon, authenticated;
