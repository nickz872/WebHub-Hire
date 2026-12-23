import { test, expect } from "@playwright/test";

test("safe zero-key health endpoint", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true); expect(body.app).toBe("webhub-hire");
  expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
  expect(body.missingEnvByFeature).toEqual({
    supabase: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"],
    ai: ["AI_PROVIDER", "OPENAI_API_KEY", "ANTHROPIC_API_KEY"],
    stripe: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "STRIPE_SEEKER_PRICE_ID"],
  });
  expect(Object.keys(body).sort()).toEqual(["app", "missingEnvByFeature", "ok", "timestamp"]);
});

test("desktop universe transition and both routes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Potential without limits." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Our team's recommended toolkit." })).toBeVisible();
  expect(await page.locator(".hero-visual img").evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  await page.locator(".hero-actions .primary").click();
  await expect(page.locator("#universe-transition")).toBeVisible();
  await expect(page).toHaveURL(/\/find-work$/);
  await expect(page.locator("#universe-transition")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Find work." })).toBeVisible();
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page.locator("#universe-transition")).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  await page.locator(".hero-actions .secondary").click();
  await expect(page.locator("#universe-transition")).toBeVisible();
  await expect(page).toHaveURL(/\/hire-talent$/);
  await expect(page.locator("#universe-transition")).toBeHidden();
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#universe-transition")).toBeHidden();
  expect(errors).toEqual([]);
});

test("375px mobile, reduced motion, no-WebGL fallback", async ({ browser }) => {
  for (const fallback of ["reduced-motion", "no-webgl"]) {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, deviceScaleFactor: 2, reducedMotion: fallback === "reduced-motion" ? "reduce" : "no-preference" });
    if (fallback === "no-webgl") {
      await context.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
          if (type === "webgl" || type === "webgl2") return null;
          return Reflect.apply(original, this, [type, options]);
        } as typeof original;
      });
    }
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Potential without limits." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator(".hero-actions .secondary").click();
    await expect(page).toHaveURL(/\/hire-talent$/);
    await expect(page.locator("#universe-transition")).toBeHidden();
    await page.getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await context.close();
  }
});
