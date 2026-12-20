import { test, expect } from "@playwright/test";
test("Two browsers share a trip and owner removes editor", async ({
  browser,
  page,
}) => {
  const guest = await browser.newPage();
  await page.goto("/");
  const trips = page.locator("nav button").filter({ hasText: "Trips" });
  await trips.click();
  const modal = page.locator(".trips");
  await expect(modal.locator("p[role=status]")).toHaveText("Synced", {
    timeout: 15000,
  });
  await modal.locator("input[placeholder]").fill("Verify sync");
  await modal.getByText("+ Create trip").click();
  await expect(modal.locator(".primary")).toContainText("Verify sync");
  await modal.getByText("Create invite link").click();
  const invite = modal.locator("input[readonly]");
  await invite.waitFor();
  await guest.goto(await invite.inputValue());
  await expect(guest.locator(".banner h1")).toHaveText("Verify sync", {
    timeout: 15000,
  });
  await guest.locator(".banner button").click();
  await guest.locator("input[name=name]").fill("Shared test");
  await guest.locator("input[name=end]").fill("2026-12-30");
  await guest.locator(".dates-form button.primary").click();
  await expect(modal.locator(".primary")).toContainText("Shared test", {
    timeout: 18000,
  });
  await modal.getByText(/Remove editor/).click();
  await expect(invite).toHaveCount(0);
  await expect(guest.locator(".sync-message")).toContainText("Open Trips", {
    timeout: 18000,
  });
  page.on("dialog", (d) => d.accept());
  await modal.getByText("Delete trip").click();
  await expect(modal.locator(".primary")).toContainText("Penang");
  await guest.close();
});
