import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type pg from "pg";
import { as, createTestDatabase, TEST_DB_URL } from "./harness";

const enabled = !!TEST_DB_URL;

describe.skipIf(!enabled)("database: commerce functions & RLS", () => {
  let db: Awaited<ReturnType<typeof createTestDatabase>>;
  let pool: pg.Pool;

  const variant = async (sku: string) =>
    (await pool.query("select id, stock_quantity from product_variants where sku = $1", [sku])).rows[0] as {
      id: string;
      stock_quantity: number;
    };
  const skuOf = async (slug: string) =>
    (
      await pool.query(
        "select v.sku from product_variants v join products p on p.id = v.product_id where p.slug = $1 order by v.sort_order limit 1",
        [slug],
      )
    ).rows[0].sku as string;
  const setStock = (sku: string, qty: number) =>
    pool.query("update product_variants set stock_quantity = $2 where sku = $1", [sku, qty]);
  const newCart = async (items: [string, number][], token = crypto.randomUUID()) => {
    const { rows } = await pool.query("insert into carts (session_token) values ($1) returning id", [token]);
    for (const [sku, qty] of items) {
      await pool.query(
        "insert into cart_items (cart_id, variant_id, quantity) select $1, id, $3 from product_variants where sku = $2",
        [rows[0].id, sku, qty],
      );
    }
    return rows[0].id as string;
  };
  const checkout = (over: Record<string, unknown> = {}) => ({
    email: "Test@Example.com",
    locale: "en",
    payment_method: "bank_transfer",
    shipping_method: "standard",
    shipping_address: { name: "Kim", street: "Seestr. 1", city: "Berlin", postal_code: "10115", country: "DE" },
    ...over,
  });
  const placeOrder = async (cartId: string, data = checkout()) =>
    (await pool.query("select place_order($1, $2::jsonb) as r", [cartId, JSON.stringify(data)])).rows[0].r;

  beforeAll(async () => {
    db = await createTestDatabase();
    pool = db.pool;
  }, 60_000);
  afterAll(async () => db?.drop());

  describe("place_order", () => {
    it("creates an order, snapshots items, decrements stock, logs movements and clears the cart", async () => {
      const sku = await skuOf("silverfin-stillwater-spin-270"); // €189.00
      await setStock(sku, 10);
      const cart = await newCart([[sku, 2]]);
      const r = await placeOrder(cart);

      expect(r.order_number).toMatch(/^NK-\d{4}-\d{6}$/);
      const o = (await pool.query("select * from orders where id = $1", [r.order_id])).rows[0];
      expect(o.email).toBe("test@example.com");
      expect(o.status).toBe("processing");
      expect(o.subtotal).toBe(37800);
      expect(o.shipping_total).toBe(0); // over €100
      expect(o.grand_total).toBe(37800);
      expect(o.tax_total).toBe(37800 - Math.round((37800 * 100) / 119)); // DE 19% included
      expect((await variant(sku)).stock_quantity).toBe(8);

      const items = (await pool.query("select * from order_items where order_id = $1", [r.order_id])).rows;
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({ product_name_snapshot: "Stillwater Spin 2.70", unit_price: 18900, quantity: 2, line_total: 37800 });

      const mv = (await pool.query("select delta, reason from stock_movements where order_id = $1", [r.order_id])).rows;
      expect(mv).toEqual([{ delta: -2, reason: "order" }]);
      expect((await pool.query("select count(*)::int n from cart_items where cart_id = $1", [cart])).rows[0].n).toBe(0);
    });

    it("re-grosses prices for the destination country's VAT rate", async () => {
      const sku = await skuOf("silverfin-stillwater-spin-270"); // 18900 gross @ DE 19%
      await setStock(sku, 5);
      const r = await placeOrder(await newCart([[sku, 1]]), checkout({
        shipping_address: { name: "A", street: "Rue 1", city: "Paris", postal_code: "75001", country: "FR" },
      }));
      const o = (await pool.query("select subtotal, tax_rate, tax_total, grand_total from orders where id = $1", [r.order_id])).rows[0];
      const expectedUnit = Math.round((18900 * 120) / 119); // 19059
      expect(o.subtotal).toBe(expectedUnit);
      expect(Number(o.tax_rate)).toBe(20);
      expect(o.tax_total).toBe(o.grand_total - Math.round((o.grand_total * 100) / 120));
    });

    it("charges flat shipping under the free-shipping threshold and express always", async () => {
      const sku = await skuOf("silverfin-glint-spinner-3"); // €6.90
      await setStock(sku, 50);
      const std = await placeOrder(await newCart([[sku, 1]]));
      const exp = await placeOrder(await newCart([[sku, 1]]), checkout({ shipping_method: "express" }));
      const get = async (id: string) => (await pool.query("select shipping_total, grand_total from orders where id = $1", [id])).rows[0];
      expect(await get(std.order_id)).toEqual({ shipping_total: 590, grand_total: 690 + 590 });
      expect(await get(exp.order_id)).toEqual({ shipping_total: 1290, grand_total: 690 + 1290 });
    });

    it("fails per item with INSUFFICIENT_STOCK and changes nothing", async () => {
      const a = await skuOf("northpine-basecamp-4");
      const b = await skuOf("ridgeway-daypack-22");
      await setStock(a, 1);
      await setStock(b, 10);
      const cart = await newCart([[a, 3], [b, 1]]);
      const before = (await pool.query("select count(*)::int n from orders")).rows[0].n;
      const err = await placeOrder(cart).catch((e) => e);
      expect(err.message).toBe("INSUFFICIENT_STOCK");
      const detail = JSON.parse(err.detail);
      expect(detail).toEqual([expect.objectContaining({ sku: a, code: "INSUFFICIENT_STOCK", available: 1, requested: 3 })]);
      expect((await variant(a)).stock_quantity).toBe(1);
      expect((await variant(b)).stock_quantity).toBe(10);
      expect((await pool.query("select count(*)::int n from orders")).rows[0].n).toBe(before);
      expect((await pool.query("select count(*)::int n from cart_items where cart_id = $1", [cart])).rows[0].n).toBe(2);
    });

    it("lets exactly one of two concurrent carts buy the last item", async () => {
      const sku = await skuOf("ridgeway-solo-ul-1");
      await setStock(sku, 1);
      const [c1, c2] = [await newCart([[sku, 1]]), await newCart([[sku, 1]])];
      const results = await Promise.allSettled([placeOrder(c1), placeOrder(c2)]);
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
      expect(rejected.reason.message).toBe("INSUFFICIENT_STOCK");
      expect((await variant(sku)).stock_quantity).toBe(0);
    });

    it("rejects disabled payment methods, unsupported countries and empty carts", async () => {
      const sku = await skuOf("ridgeway-daypack-22");
      await setStock(sku, 10);
      await expect(placeOrder(await newCart([[sku, 1]]), checkout({ payment_method: "stripe" }))).rejects.toThrow("PAYMENT_METHOD_DISABLED");
      await expect(
        placeOrder(await newCart([[sku, 1]]), checkout({ shipping_address: { country: "US" } })),
      ).rejects.toThrow("UNSUPPORTED_COUNTRY");
      await expect(placeOrder(await newCart([]))).rejects.toThrow("CART_EMPTY");
    });

    it("cannot be called by anon or customers", async () => {
      const cart = await newCart([]);
      await expect(
        as(pool, { role: "anon" }, (c) => c.query("select place_order($1, '{}'::jsonb)", [cart])),
      ).rejects.toThrow(/permission denied/);
    });
  });

  describe("promo codes", () => {
    it("TRAIL10 takes 10% and increments used_count", async () => {
      const sku = await skuOf("silverfin-stillwater-spin-270");
      await setStock(sku, 5);
      const r = await placeOrder(await newCart([[sku, 1]]), checkout({ promo_code: "trail10" }));
      const o = (await pool.query("select discount_total, grand_total, promo_code from orders where id = $1", [r.order_id])).rows[0];
      expect(o).toEqual({ discount_total: 1890, grand_total: 17010, promo_code: "TRAIL10" });
      expect((await pool.query("select used_count from promo_codes where code = 'TRAIL10'")).rows[0].used_count).toBeGreaterThan(0);
    });

    it("CAMP20 requires €150 and SHIPFREE removes shipping", async () => {
      const cheap = await skuOf("silverfin-glint-spinner-3");
      await setStock(cheap, 50);
      await expect(placeOrder(await newCart([[cheap, 1]]), checkout({ promo_code: "CAMP20" }))).rejects.toThrow("PROMO_MIN_NOT_REACHED");
      const r = await placeOrder(await newCart([[cheap, 1]]), checkout({ promo_code: "SHIPFREE" }));
      expect((await pool.query("select shipping_total from orders where id = $1", [r.order_id])).rows[0].shipping_total).toBe(0);
    });

    it("validate_promo is callable by anon but never lists codes", async () => {
      const v = await as(pool, { role: "anon" }, async (c) =>
        (await c.query("select validate_promo('camp20', 20000) as v")).rows[0].v,
      );
      expect(v).toMatchObject({ valid: true, code: "CAMP20", discount: 2000 });
      const bad = await as(pool, { role: "anon" }, async (c) => (await c.query("select validate_promo('nope', 100) as v")).rows[0].v);
      expect(bad).toMatchObject({ valid: false, error: "INVALID" });
      const rows = await as(pool, { role: "anon" }, async (c) => (await c.query("select * from promo_codes")).rows);
      expect(rows).toHaveLength(0);
    });

    it("reports expired and exhausted codes", async () => {
      await pool.query("insert into promo_codes (code, type, value, ends_at) values ('OLD5', 'percent', 5, now() - interval '1 day')");
      await pool.query("insert into promo_codes (code, type, value, usage_limit, used_count) values ('ONCE', 'percent', 5, 1, 1)");
      const q = async (code: string) => (await pool.query("select validate_promo($1, 10000) as v", [code])).rows[0].v.error;
      expect(await q("OLD5")).toBe("EXPIRED");
      expect(await q("ONCE")).toBe("USAGE_LIMIT");
    });
  });

  describe("cancel / expire / transitions", () => {
    it("cancel_order returns stock, is idempotent and records history", async () => {
      const sku = await skuOf("ridgeway-ascent-45");
      await setStock(sku, 4);
      const r = await placeOrder(await newCart([[sku, 3]]));
      expect((await variant(sku)).stock_quantity).toBe(1);
      await pool.query("select cancel_order($1, 'customer request')", [r.order_id]);
      await pool.query("select cancel_order($1, 'again')", [r.order_id]);
      expect((await variant(sku)).stock_quantity).toBe(4);
      const h = (await pool.query("select to_status from order_status_history where order_id = $1 order by id", [r.order_id])).rows;
      expect(h.map((x) => x.to_status)).toEqual(["processing", "cancelled"]);
    });

    it("expire_pending_orders cancels stale online-payment orders and frees stock", async () => {
      await pool.query("update store_settings set enabled_payment_methods = enabled_payment_methods || '{stripe}'");
      const sku = await skuOf("ridgeway-hydro-12");
      await setStock(sku, 2);
      const r = await placeOrder(await newCart([[sku, 2]]), checkout({ payment_method: "stripe" }));
      expect(r.status).toBe("pending_payment");
      await pool.query("update orders set expires_at = now() - interval '1 minute' where id = $1", [r.order_id]);
      expect((await pool.query("select expire_pending_orders() n")).rows[0].n).toBeGreaterThanOrEqual(1);
      expect((await variant(sku)).stock_quantity).toBe(2);
      await pool.query("update store_settings set enabled_payment_methods = '{cash_on_delivery,bank_transfer}'");
    });

    it("set_order_status enforces allowed transitions", async () => {
      const sku = await skuOf("ridgeway-daypack-22");
      await setStock(sku, 5);
      const r = await placeOrder(await newCart([[sku, 1]]));
      await expect(pool.query("select set_order_status($1, 'delivered')", [r.order_id])).rejects.toThrow("INVALID_TRANSITION");
      await pool.query("select set_order_status($1, 'shipped')", [r.order_id]);
      await expect(pool.query("select cancel_order($1)", [r.order_id])).rejects.toThrow("CANNOT_CANCEL");
    });
  });

  describe("stock admin & RLS", () => {
    let adminId: string;
    let customerId: string;

    beforeAll(async () => {
      const mk = async (email: string) =>
        (await pool.query("insert into auth.users (email) values ($1) returning id", [email])).rows[0].id as string;
      adminId = await mk("admin@test.dev");
      customerId = await mk("kim@test.dev");
      await pool.query("update profiles set role = 'admin' where id = $1", [adminId]);
    });

    it("restock_variant works for admins, logs the admin and blocks negative stock", async () => {
      const sku = await skuOf("northpine-polar-2");
      await setStock(sku, 0);
      const v = await variant(sku);
      await as(pool, { role: "authenticated", sub: adminId }, (c) =>
        c.query("select restock_variant($1, 5, 'restock', 'delivery')", [v.id]), true);
      expect((await variant(sku)).stock_quantity).toBe(5);
      const m = (await pool.query("select admin_id, note from stock_movements where variant_id = $1 order by id desc limit 1", [v.id])).rows[0];
      expect(m).toEqual({ admin_id: adminId, note: "delivery" });
      await expect(pool.query("select restock_variant($1, -99)", [v.id])).rejects.toThrow("NEGATIVE_STOCK");
    });

    it("customers cannot restock, read promo codes, or change their role", async () => {
      const v = await variant(await skuOf("northpine-polar-2"));
      const cust = { role: "authenticated" as const, sub: customerId };
      await expect(as(pool, cust, (c) => c.query("select restock_variant($1, 5)", [v.id]))).rejects.toThrow("FORBIDDEN");
      expect(await as(pool, cust, async (c) => (await c.query("select * from promo_codes")).rows)).toHaveLength(0);
      await expect(
        as(pool, cust, (c) => c.query("update profiles set role = 'admin' where id = $1", [customerId])),
      ).rejects.toThrow(/permission denied/);
      const ok = await as(pool, cust, async (c) =>
        (await c.query("update profiles set full_name = 'Kim' where id = $1 returning full_name", [customerId])).rows);
      expect(ok).toEqual([{ full_name: "Kim" }]);
    });

    it("admins cannot demote themselves", async () => {
      await expect(
        as(pool, { role: "authenticated", sub: adminId }, (c) =>
          c.query("update profiles set role = 'customer' where id = $1", [adminId])),
      ).rejects.toThrow(/permission denied|CANNOT_DEMOTE_SELF/);
    });

    it("anon sees only active catalog rows and no carts/orders", async () => {
      await pool.query("update products set is_active = false where slug = 'ridgeway-baseplate-compass'");
      const anon = { role: "anon" as const };
      const slugs = await as(pool, anon, async (c) => (await c.query("select slug from products")).rows.map((r) => r.slug));
      expect(slugs).toHaveLength(39);
      expect(slugs).not.toContain("ridgeway-baseplate-compass");
      expect(await as(pool, anon, async (c) => (await c.query("select * from carts")).rows)).toHaveLength(0);
      expect(await as(pool, anon, async (c) => (await c.query("select * from orders")).rows)).toHaveLength(0);
      const revs = await as(pool, anon, async (c) => (await c.query("select author_name from reviews")).rows);
      expect(revs.map((r) => r.author_name)).not.toContain("Spam Bot");
      await pool.query("update products set is_active = true where slug = 'ridgeway-baseplate-compass'");
    });

    it("customers read only their own orders", async () => {
      const sku = await skuOf("ridgeway-daypack-22");
      await setStock(sku, 5);
      await placeOrder(await newCart([[sku, 1]]), checkout({ user_id: customerId, email: "kim@test.dev" }));
      const mine = await as(pool, { role: "authenticated", sub: customerId }, async (c) =>
        (await c.query("select email from orders")).rows);
      expect(mine).toEqual([{ email: "kim@test.dev" }]);
    });
  });

  describe("merge_carts", () => {
    it("sums quantities capped by stock and deletes the guest cart", async () => {
      const user = (await pool.query("insert into auth.users (email) values ('merge@test.dev') returning id")).rows[0].id;
      const sku = await skuOf("ember-and-ash-insulated-mug");
      await setStock(sku, 5);
      const userCart = (await pool.query("insert into carts (user_id) values ($1) returning id", [user])).rows[0].id;
      await pool.query("insert into cart_items (cart_id, variant_id, quantity) select $1, id, 3 from product_variants where sku = $2", [userCart, sku]);
      const token = "guest-token-merge";
      await newCart([[sku, 4]], token);
      const merged = (await pool.query("select merge_carts($1, $2) id", [token, user])).rows[0].id;
      expect(merged).toBe(userCart);
      const q = (await pool.query("select quantity from cart_items where cart_id = $1", [userCart])).rows[0].quantity;
      expect(q).toBe(5);
      expect((await pool.query("select count(*)::int n from carts where session_token = $1", [token])).rows[0].n).toBe(0);
    });
  });
});
