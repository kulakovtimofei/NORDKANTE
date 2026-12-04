-- Kit discount: auto-applied promo when a ready-to-go kit is added to the cart.
insert into public.promo_codes (code, type, value, min_order_amount) values ('KIT10', 'percent', 10, 0) on conflict do nothing;
