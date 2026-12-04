import { chromium } from "playwright";
const BASE = process.env.BASE_URL || "http://localhost:3025";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => { try { localStorage.setItem("goodput.tour.v1", "done"); } catch {} });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Enter the demo fleet/i }).first().click();
await page.waitForURL("**/control", { timeout: 20000 });

const paths = ["control", "fleet", "jobs", "capacity", "incidents", "fabric", "power", "telemetry", "academy", "runbooks", "log", "teams", "settings"];
let failed = false;
for (const p of paths) {
  await page.goto(`${BASE}/${p}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  const ok = info.sw <= info.iw + 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${p} ${info.sw}/${info.iw}`);
  if (!ok) failed = true;
}
// one shift on mobile
await page.goto(`${BASE}/academy/t0-badge-in`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Start shift/i }).click();
await page.waitForURL("**/control", { timeout: 15000 });
await page.waitForTimeout(800);
const strip = await page.locator(".shift-strip").count();
console.log(strip ? "ok   shift strip on mobile" : "FAIL shift strip missing");
await browser.close();
console.log("console errors:", errors.length);
if (errors.length) console.log(errors);
if (failed || !strip || errors.length) process.exit(1);
