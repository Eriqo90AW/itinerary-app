import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 55000,
  testDir: "tests",
  workers: 2,
  use: {
    baseURL: "http://localhost:5187",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "vite preview --host localhost --port 5187",
    url: "http://localhost:5187",
    reuseExistingServer: true,
  },
});
