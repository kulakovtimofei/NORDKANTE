-- Swap category placeholder images for product photos (public/images/products/<model>.webp)
-- on products whose 3D model type has a photo. Only touches rows still pointing at a placeholder.
update public.product_images pi
set url = '/images/products/' || p.model_3d_type::text || '.webp'
from public.products p
where pi.product_id = p.id
  and pi.url like '/images/placeholders/%'
  and p.model_3d_type::text in ('rod', 'reel', 'lure', 'tent', 'sleepingbag', 'stove', 'lantern', 'backpack');
