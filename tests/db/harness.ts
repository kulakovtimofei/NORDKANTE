/**
 * Integration-test harness: builds a throwaway database from supabase-shim + migrations + seed.
 * Requires TEST_DATABASE_URL (a superuser connection to a plain Postgres 15+), e.g.
 *   TEST_DATABASE_URL=postgres://postgres@localhost:54329/postgres npm run test:db
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

export const TEST_DB_URL = process.env.TEST_DATABASE_URL;
const root = join(__dirname, "..", "..", "supabase");

export async function createTestDatabase() {
  const name = `nk_test_${process.pid}_${Math.floor(Math.random() * 1e6)}`;
  const admin = new pg.Client({ connectionString: TEST_DB_URL });
  await admin.connect();
  await admin.query(`create database ${name}`);
  await admin.end();

  const url = new URL(TEST_DB_URL!);
  url.pathname = `/${name}`;
  const pool = new pg.Pool({ connectionString: url.toString(), max: 8 });

  const files = [
    join(root, "tests", "supabase-shim.sql"),
    ...readdirSync(join(root, "migrations")).sort().map((f) => join(root, "migrations", f)),
    join(root, "seed.sql"),
  ];
  const c = await pool.connect();
  try {
    await c.query("set client_min_messages = warning");
    for (const f of files) await c.query(readFileSync(f, "utf8"));
  } finally {
    c.release();
  }

  return {
    pool,
    async drop() {
      await pool.end();
      const a = new pg.Client({ connectionString: TEST_DB_URL });
      await a.connect();
      await a.query(`drop database if exists ${name} with (force)`);
      await a.end();
    },
  };
}

export type Role = { role: "anon" } | { role: "authenticated"; sub: string } | { role: "service_role" };

/** Runs fn inside a transaction acting as a PostgREST role (RLS applies). Rolled back unless commit=true. */
export async function as<T>(pool: pg.Pool, who: Role, fn: (c: pg.PoolClient) => Promise<T>, commit = false) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query(`set local role ${who.role}`);
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(who)]);
    const r = await fn(c);
    await c.query(commit ? "commit" : "rollback");
    return r;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
