import { test, expect } from "@playwright/test";
test("login, home and styleguide render", async ({ page, request }) => {
  const pw = process.env.APP_PASSWORD;
  if (pw) { const r = await request.post("/api/login", { data: { password: pw } }); expect(r.ok()).toBeTruthy(); await page.context().addCookies((await request.storageState()).cookies); }
  await page.goto("/"); await expect(page.getByRole("heading", { name: /understand mathematics/i })).toBeVisible();
  await page.goto("/styleguide"); await expect(page.getByRole("heading", { name: /styleguide/i })).toBeVisible();
});
