import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const response = await page.goto("./");
  expect(response.ok()).toBeTruthy();
  await expect(page.locator("#next canvas")).toHaveCount(3);
  await page.evaluate(() => document.fonts.ready);
  expect(errors).toEqual([]);
});
test("keyboard, match, pause, help, settings and best score", async ({ page }) => {
  await page.locator("#play").click();
  await page.keyboard.press("Space");
  await expect(page.locator("#groups")).toHaveText("1");
  await expect(page.locator("#score")).toHaveText("000120");
  await page.keyboard.press("p");
  await expect(page.locator("#status")).toHaveText("Пауза");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#score")).toHaveText("000120");
  await page.locator("#resume").click();
  await page.locator("#help").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.locator("#symbols").check();
  await page.getByText("Понятно").click();
  await expect(page.locator("#overlay")).toBeHidden();
  await page.locator("#sound").click();
  await page.reload();
  await expect(page.locator("#best")).toHaveText("120");
  await expect(page.locator("#score")).toHaveText("000000");
  await expect(page.locator("#symbols")).toBeChecked();
  await expect(page.locator("#sound")).toHaveAttribute("aria-pressed", "false");
});
test("game over and restart", async ({ page }) => {
  for (let i = 0; i < 35 && !(await page.locator("#overlay").isVisible()); i++) {
    await page.keyboard.press("Space");
    await expect(page.locator("#bonus")).toBeEmpty();
  }
  await expect(page.locator("#status")).toHaveText("Игра окончена");
  await page.locator("#resume").click();
  await expect(page.locator("#score")).toHaveText("000000");
  await expect(page.locator("#overlay")).toBeHidden();
});
test.describe("phone", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  test("touch controls and layout", async ({ page }) => {
    const nav = page.locator("nav");
    await expect(nav).toBeInViewport({ ratio: 1 });
    await page.locator("#play").tap();
    await page.getByLabel("Сбросить").tap();
    await expect(page.locator("#groups")).toHaveText("1");
    await expect(page.locator("#bonus")).toBeEmpty();
    await page.getByLabel("Повернуть").tap();
    await page.getByLabel("Ускорить").tap();
    await expect(page.locator("#score")).toHaveText("000121");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });
});
if (!process.env.GAME_URL)
  test("local deployment serves only build assets with security headers", async ({ request }) => {
    const response = await request.get("./");
    expect(response.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect((await request.get("./package.json")).status()).toBe(404);
  });
