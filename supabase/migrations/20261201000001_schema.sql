-- NORDKANTE — core schema
-- Money: integer EUR cents. Prices are stored GROSS (incl. VAT at store_settings.home_country rate).

create extension if not exists pgcrypto with schema extensions;

-- ── Enums ─────────────────────────────────────────────────────────────────────
create type public.locale as enum ('en', 'de', 'ru');
create type public.user_role as enum ('customer', 'admin');
create type public.order_status as enum
  ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'failed', 'refunded');
create type public.payment_method as enum ('stripe', 'cash_on_delivery', 'bank_transfer');
create type public.shipping_method as enum ('standard', 'express');
create type public.stock_reason as enum
  ('restock', 'order', 'order_cancelled', 'manual_adjustment', 'return');
create type public.promo_type as enum ('percent', 'fixed', 'free_shipping');
create type public.model_3d_type as enum
  ('none', 'rod', 'reel', 'tent', 'lantern', 'backpack', 'lure', 'sleepingbag', 'stove');

-- ── Helpers ───────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ── Users ─────────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  role public.user_role not null default 'customer',
  preferred_locale public.locale not null default 'en',
  deletion_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  street text not null,
  city text not null,
  postal_code text not null,
  country char(2) not null,
  phone text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index addresses_one_default on public.addresses (user_id) where is_default;
create index addresses_user_idx on public.addresses (user_id);

-- ── Catalog ───────────────────────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  parent_id uuid references public.categories (id) on delete set null,
  sort_order int not null default 0,
  image_url text,
  is_active boolean not null default true,
  -- contextual spec fields / filter facets, e.g. [{"key":"length_m","type":"number","unit":"m","filter":"range"}]
  spec_schema jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_parent_idx on public.categories (parent_id);

create table public.category_translations (
  category_id uuid not null references public.categories (id) on delete cascade,
  locale public.locale not null,
  name text not null,
  description text,
  primary key (category_id, locale)
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  brand_id uuid references public.brands (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  base_price int not null check (base_price >= 0),
  compare_at_price int check (compare_at_price is null or compare_at_price >= 0),
  model_3d_type public.model_3d_type not null default 'none',
  model_url text,
  specs jsonb not null default '{}'::jsonb,
  badges text[] not null default '{}',
  weight_g int check (weight_g is null or weight_g >= 0),
  is_active boolean not null default false,
  is_featured boolean not null default false,
  rating_avg numeric(3, 2) not null default 0,
  rating_count int not null default 0,
  sold_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id) where is_active;
create index products_brand_idx on public.products (brand_id) where is_active;
create index products_specs_idx on public.products using gin (specs);

create table public.product_translations (
  product_id uuid not null references public.products (id) on delete cascade,
  locale public.locale not null,
  name text not null,
  description text,
  features jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  search tsvector generated always as (
    to_tsvector('simple'::regconfig, coalesce(name, '') || ' ' || coalesce(description, ''))
  ) stored,
  primary key (product_id, locale)
);
create index product_translations_search_idx on public.product_translations using gin (search);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  storage_path text,
  alt jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique,
  color_key text,
  color_hex text check (color_hex is null or color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  size text,
  price_override int check (price_override is null or price_override >= 0),
  stock_quantity int not null default 0 check (stock_quantity >= 0),
  low_stock_threshold int not null default 3 check (low_stock_threshold >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_variants_product_idx on public.product_variants (product_id);

-- ── Settings & tax ────────────────────────────────────────────────────────────
create table public.vat_rates (
  country char(2) primary key,
  rate numeric(5, 2) not null check (rate >= 0 and rate < 100),
  updated_at timestamptz not null default now()
);

create table public.store_settings (
  id boolean primary key default true check (id),
  home_country char(2) not null default 'DE',
  prices_include_vat boolean not null default true,
  free_shipping_threshold int not null default 10000,
  flat_shipping_rate int not null default 590,
  express_shipping_rate int not null default 1290,
  enabled_payment_methods public.payment_method[] not null
    default array['cash_on_delivery', 'bank_transfer']::public.payment_method[],
  shipping_countries char(2)[] not null default '{}',
  usd_rate numeric(10, 4) not null default 1.08 check (usd_rate > 0),
  store_email text,
  low_stock_email_alerts boolean not null default true,
  bank_details jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ── Promo codes ───────────────────────────────────────────────────────────────
create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  type public.promo_type not null,
  value int not null default 0 check (value >= 0),
  min_order_amount int not null default 0 check (min_order_amount >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit int check (usage_limit is null or usage_limit > 0),
  used_count int not null default 0 check (used_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (type <> 'percent' or value between 1 and 100)
);
create unique index promo_codes_code_ci on public.promo_codes (lower(code));

-- ── Carts & wishlists ─────────────────────────────────────────────────────────
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  session_token text unique,
  currency text not null default 'EUR',
  promo_code_id uuid references public.promo_codes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  check (user_id is not null or session_token is not null)
);
create unique index carts_user_unique on public.carts (user_id) where user_id is not null;

create table public.cart_items (
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity int not null check (quantity > 0),
  unit_price_seen int not null default 0,
  added_at timestamptz not null default now(),
  primary key (cart_id, variant_id)
);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  session_token text,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_id is not null or session_token is not null)
);
create unique index wishlists_user_product on public.wishlists (user_id, product_id) where user_id is not null;
create unique index wishlists_session_product on public.wishlists (session_token, product_id) where session_token is not null;

-- ── Orders ────────────────────────────────────────────────────────────────────
create sequence public.order_number_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  access_token text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  user_id uuid references public.profiles (id) on delete set null,
  email text not null,
  status public.order_status not null,
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'unpaid',
  shipping_method public.shipping_method not null default 'standard',
  stripe_session_id text unique,
  stripe_payment_intent text,
  locale public.locale not null default 'en',
  currency text not null default 'EUR',
  subtotal int not null,
  discount_total int not null default 0,
  shipping_total int not null default 0,
  tax_total int not null default 0,
  tax_rate numeric(5, 2) not null default 0,
  grand_total int not null,
  shipping_address jsonb not null,
  billing_address jsonb,
  promo_code text,
  promo_code_id uuid references public.promo_codes (id) on delete set null,
  customer_note text,
  admin_note text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_email_idx on public.orders (lower(email));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name_snapshot text not null,
  sku_snapshot text not null,
  variant_label_snapshot text,
  image_url_snapshot text,
  unit_price int not null,
  quantity int not null check (quantity > 0),
  line_total int not null
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  changed_by uuid references public.profiles (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  delta int not null check (delta <> 0),
  reason public.stock_reason not null,
  order_id uuid references public.orders (id) on delete set null,
  admin_id uuid references public.profiles (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index stock_movements_variant_idx on public.stock_movements (variant_id, created_at desc);

-- ── Community / marketing ─────────────────────────────────────────────────────
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  title text,
  body text not null,
  locale public.locale not null default 'en',
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index reviews_user_product on public.reviews (product_id, user_id) where user_id is not null;
create index reviews_product_idx on public.reviews (product_id) where is_approved;

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  locale public.locale not null default 'en',
  body text not null,
  answer text,
  answered_at timestamptz,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  locale public.locale not null default 'en',
  consent_at timestamptz not null default now(),
  source text,
  created_at timestamptz not null default now()
);
create unique index newsletter_email_ci on public.newsletter_subscribers (lower(email));

create table public.stock_notifications (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  email text not null,
  locale public.locale not null default 'en',
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index stock_notifications_unique on public.stock_notifications (variant_id, lower(email));

create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  translations jsonb not null default '{}'::jsonb, -- {"en":{"name":..,"description":..},...}
  image_url text,
  bundle_price int not null check (bundle_price >= 0),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.bundle_items (
  bundle_id uuid not null references public.bundles (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  primary key (bundle_id, variant_id)
);

-- ── Infra ─────────────────────────────────────────────────────────────────────
create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

create table public.deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text,
  requested_at timestamptz not null default now(),
  processed_at timestamptz
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles','addresses','categories','brands','products',
    'product_variants','promo_codes','carts','orders','store_settings','vat_rates'] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_updated_at', t);
  end loop;
end $$;
