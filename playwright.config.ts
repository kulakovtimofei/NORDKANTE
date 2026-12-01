import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3100);
const ADMIN_PORT = PORT + 1;
// Lets Node fetch use HTTPS_PROXY in sandboxed environments; harmless elsewhere.
const env = { NODE_USE_ENV_PROXY: "1", CART_DEV_MEMORY: "1" };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  use: { trace: "off" },
  projects: [
    { name: "desktop", testIgnore: /admin2?\.spec/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, baseURL: `http://localhost:${PORT}` } },
    { name: "mobile", testIgnore: /admin2?\.spec/, use: { ...devices["Pixel 7"], baseURL: `http://localhost:${PORT}` } },
    // Admin preview server: in-memory data + ADMIN_PREVIEW=1 (never used against Supabase)
    { name: "admin", testMatch: /admin2?\.spec/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, baseURL: `http://localhost:${ADMIN_PORT}` } },
  ],
  webServer: [
    { command: `npm run start -- -p ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI, timeout: 120_000, env },
    { command: `npm run start -- -p ${ADMIN_PORT}`, port: ADMIN_PORT, reuseExistingServer: !process.env.CI, timeout: 120_000, env: { ...env, ADMIN_PREVIEW: "1" } },
  ],
});
