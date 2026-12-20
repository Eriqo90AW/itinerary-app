import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 80000,
  testDir: "tests",
  workers: 1,
  use: {
    baseURL: "http://localhost:5187",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "vite --host localhost --port 5187",
    url: "http://localhost:5187",
    reuseExistingServer: true,
  },
});
