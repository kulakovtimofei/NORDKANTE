/**
 * Creates (or promotes) the store admin from ADMIN_EMAIL / ADMIN_PASSWORD.
 * Usage: npm run db:admin   (reads .env.local; needs SUPABASE_SERVICE_ROLE_KEY)
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

function fail(msg: string): never {
  console.error(`✖ ${msg}`);
  process.exit(1);
}

if (!url || !serviceKey) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
if (!email || !password) fail("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local");
if (password.length < 12) fail("ADMIN_PASSWORD must be at least 12 characters");

const supabase = createClient<Database>(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findUserId(target: string) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(error.message);
    const hit = data.users.find((u) => u.email?.toLowerCase() === target);
    if (hit) return hit.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  let userId = await findUserId(email!);
  if (userId) {
    console.log(`• User ${email} exists — promoting to admin`);
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: email!,
      password: password!,
      email_confirm: true,
      user_metadata: { full_name: "Store Admin", locale: "en" },
    });
    if (error) fail(error.message);
    userId = data.user.id;
    console.log(`• Created user ${email}`);
  }

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId, role: "admin", full_name: "Store Admin" }, { onConflict: "id" });
  if (error) fail(error.message);
  console.log("✔ Admin ready. Log in at /en/login and open /en/admin");
}

main();
