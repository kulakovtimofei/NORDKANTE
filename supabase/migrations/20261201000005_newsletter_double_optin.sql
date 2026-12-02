-- Newsletter double opt-in (DSGVO/UWG): a subscription only counts once confirmed.
alter table public.newsletter_subscribers
  add column if not exists confirm_token text,
  add column if not exists confirmed_at timestamptz,
  add column if not exists unsubscribed_at timestamptz;
create unique index if not exists newsletter_confirm_token on public.newsletter_subscribers (confirm_token) where confirm_token is not null;
