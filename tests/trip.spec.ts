import { test, expect } from "@playwright/test";
for (const width of [360, 390, 768, 1440]) {
  test("Trip at " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await expect(page.locator(".pin").first()).toBeAttached();
    await page.getByTitle("My location").click();
    await expect(page.locator(".warning")).toBeVisible();
    await page.locator(".warning").click();
    await page.getByTitle("Legend").click();
    await expect(page.locator(".key span")).toHaveCount(7);
    await page.getByTitle("Legend").click();
    await page.locator(".search input").fill("Kek Lok");
    await page.locator("article .heart").first().click();
    await page.locator(".entry").first().click();
    await page.getByText("Add to itinerary").click();
    await page.getByLabel("Name", { exact: true }).fill("Test temple");
    await page.locator("dialog .primary").click();
    await expect(page.getByText("Test temple")).toBeVisible();
    await page.locator(".check").first().click();
    await expect(page.locator(".complete")).toHaveCount(1);
    await expect(page.locator(".now")).toHaveCount(1);
    await page.waitForTimeout(700);
    await page.reload();
    await page.getByText("Timeline", { exact: true }).click();
    await expect(page.locator(".complete")).toHaveCount(1);
    await page.getByText("Test temple").click();
    await page.getByText("Delete", { exact: true }).click();
    await page.getByText("Confirm deletion including spending").click();
    await expect(page.getByText("Test temple")).toHaveCount(0);
    await page.locator(".lang").click();
    await page.locator("nav").getByText("Biaya").click();
    await expect(page.locator(".expenses")).toBeVisible();
    expect(
      await page.locator("main").evaluate((m) => m.scrollWidth - m.clientWidth),
    ).toBeLessThanOrEqual(1);
    await page.reload();
    await expect(page.locator("nav")).toContainText("Jelajahi");
    await page.getByText("Favorit", { exact: true }).click();
    if (width <= 800) await page.locator(".handle").click();
    await expect(page.locator("article")).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}
test("Edit and persist budget, exchange rate, payments and extras", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("nav").getByText("Expenses").click();
  const budget = page.getByLabel("Trip budget in Malaysian Ringgit");
  const rate = page.getByLabel(/Exchange rate: Indonesian/);
  await budget.fill("1600");
  await budget.blur();
  await rate.fill("3900");
  await rate.blur();
  await expect(page.locator(".exp-budget-idr")).toHaveText("Rp 6.240.000");
  await page.locator(".exp-add-trigger").click();
  const form = page.locator("#exp-add-form");
  await form.locator("input").nth(0).fill("Airport taxi");
  await form.locator("input").nth(1).fill("55");
  await form.locator("input").nth(2).fill("42");
  await form.locator("[type=submit]").click();
  const actual = page.getByLabel(/Actual paid amount for Airport taxi/);
  await actual.fill("45");
  await actual.blur();
  await page.reload();
  await page.locator("nav").getByText("Expenses").click();
  await expect(actual).toHaveValue(/^45(\.00)?$/);
  await expect(page.locator(".exp-budget-idr")).toHaveText("Rp 6.240.000");
  await page.getByLabel("Delete extra expense: Airport taxi").click();
  await expect(actual).toHaveCount(0);
});
test("Network loss and daily route controls", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.locator(".pin").first()).toBeAttached();
  await page.getByTitle("Daily route").click();
  await page.locator(".key").getByText("Day 1").click();
  await context.setOffline(true);
  await expect(page.locator(".warning")).toContainText("offline");
  await context.setOffline(false);
  await expect(page.locator(".warning")).toHaveCount(0);
});

test("dish and heritage searches update map pins and cards", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  for (const [filter, query, name] of [
    ["Food", "Hokkien Mee", "Gurney Drive"],
    ["Food", "Apam Balik", "Chowrasta"],
    ["Food", "Nasi Lemak", "Ali Nasi Lemak"],
    ["Art", "wrought-iron", "Love Lane"],
    ["Heritage", "Blue Mansion", "Cheong Fatt Tze"],
    ["Hotels", "Blue Mansion", "Cheong Fatt Tze"],
  ]) {
    await page.locator(".filters button").filter({ hasText: filter }).click();
    await page.locator(".search input").fill(query);
    await expect(page.locator(".entry")).toHaveCount(1);
    await expect(page.locator(".entry")).toContainText(name);
    await expect(page.locator(".pin")).toHaveCount(1);
    await page.locator(".entry").click();
    await expect(page.locator("h2").filter({ hasText: name })).toBeVisible();
    await page.locator(".detail").getByLabel("Close", { exact: true }).click();
  }
});
