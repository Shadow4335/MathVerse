import { test, expect, type Page } from "@playwright/test";

const LESSON = "/chapters/quadratic-equations/ch12-discriminant-and-nature-of-roots";
const ROUTES = ["/", "/chapters", "/chapters/quadratic-equations", LESSON, "/formulas", "/practice", "/exams", "/dashboard", "/lab", "/tutor", "/resources", "/quality", "/settings", "/styleguide",
  ...["points-lines", "circles", "linear", "quadratic", "simplifier", "counting", "gcd-lcm", "euclid", "modular", "plotter", "limits", "sequences"].map((t) => `/lab/${t}`)];

function watch(page: Page) {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(`pageerror: ${String(e).slice(0, 160)}`));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(`console: ${m.text().slice(0, 160)}`); });
  return errs;
}
async function login(page: Page, request: import("@playwright/test").APIRequestContext) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return;
  const r = await request.post("/api/login", { data: { password: pw } }); expect(r.ok()).toBeTruthy();
  await page.context().addCookies((await request.storageState()).cookies);
}

test("full flow: home, lesson, practice, 3-question test, lab, tutor, dashboard, persistence, reduced motion", async ({ page, request }) => {
  const errs = watch(page);
  await login(page, request);

  await page.goto("/"); await expect(page.getByRole("heading", { name: /understand mathematics/i })).toBeVisible();

  // lesson: reveal a solution
  await page.goto(LESSON);
  await page.getByRole("button", { name: /show answer/i }).first().click();
  await expect(page.getByText(/solution|answer/i).first()).toBeVisible();

  // practice: submit an answer (any answer is graded and recorded)
  await page.goto("/practice");
  const field = page.getByLabel("Your answer").first();
  for (let k = 0; k < 12 && !(await field.count()); k++) await page.getByRole("button", { name: /random/i }).click(); // pick a typed-answer question
  await field.fill("1");
  await page.getByRole("button", { name: /^submit$/i }).first().click();
  await expect(page.getByRole("status").filter({ hasText: /correct|not quite|can.t be auto-graded|matches the stored/i }).first()).toBeVisible();

  // exam: build a 3-question test, answer, submit
  await page.goto("/exams");
  await page.getByLabel("Questions").fill("3");
  await page.getByRole("button", { name: /start test/i }).click();
  for (let i = 0; i < 3; i++) {
    const f = page.getByLabel("Your answer").first();
    if (await f.count()) await f.fill("2").catch(() => {});
    if (i < 2) await page.getByRole("button", { name: /^next$/i }).click();
  }
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /^submit/i }).first().click();
  await expect(page.getByRole("heading", { name: /results/i })).toBeVisible();

  // lab tool
  await page.goto("/lab/linear"); await expect(page.getByRole("heading").first()).toBeVisible();
  await page.goto("/tutor"); await expect(page.getByLabel("Your question")).toBeVisible();

  // dashboard shows the attempts; reload keeps them
  await page.goto("/dashboard");
  await expect(page.getByText(/attempt/i).first()).toBeVisible();
  const count = () => page.evaluate(() => new Promise<number>((res, rej) => { const o = indexedDB.open("mathverse"); o.onerror = () => rej(o.error); o.onsuccess = () => { const r = o.result.transaction("attempts").objectStore("attempts").count(); r.onsuccess = () => res(r.result); }; }));
  const before = await count(); expect(before).toBeGreaterThan(0);
  await page.reload(); await page.waitForTimeout(800);
  expect(await count()).toBe(before);

  // reduced motion: no ambient motion
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.motion)).toBe("reduced");
  const animated = await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName && /twinkle|float|breath|pulse/i.test((a as CSSAnimation).animationName)).length);
  expect(animated).toBe(0);

  expect(errs, errs.join("\n")).toEqual([]);
});

test("crawl every route: no 404/500, no console errors, no horizontal overflow", async ({ page, request }) => {
  const errs = watch(page);
  await login(page, request);
  const bad: string[] = [];
  for (const r of ROUTES) {
    let res = await page.goto(r, { waitUntil: "domcontentloaded" }).catch(() => null);
    if (!res) res = await page.goto(r, { waitUntil: "domcontentloaded" }).catch(() => null);
    if (!res || res.status() >= 400) bad.push(`${r} -> ${res?.status()}`);
    await page.waitForTimeout(500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 4) bad.push(`${r}: horizontal overflow ${over}px`);
  }
  expect(bad, bad.join("\n")).toEqual([]);
  expect(errs, errs.join("\n")).toEqual([]);
});
