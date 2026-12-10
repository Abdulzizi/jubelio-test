import { defineConfig, devices } from "@playwright/test";

const databaseUrl = process.env.E2E_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5433/jubelio_e2e";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3100",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command: "npm run migrate && npm run dev",
      cwd: "../backend",
      env: {
        PORT: "4100",
        DATABASE_URL: databaseUrl,
        CORS_ORIGIN: "http://localhost:3100",
      },
      url: "http://localhost:4100/products",
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: "npm run build && npx next start -p 3100",
      env: { NEXT_PUBLIC_API_URL: "http://localhost:4100", NEXT_DIST_DIR: ".next-e2e" },
      url: "http://localhost:3100",
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
});
