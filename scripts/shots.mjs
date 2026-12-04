import { chromium } from "playwright";
const BASE = process.env.BASE_URL || "http://localhost:3025";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => { try { localStorage.setItem("goodput.tour.v1", "done"); } catch {} });
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Enter the demo fleet/i }).first().click();
await page.waitForURL("**/control", { timeout: 20000 });
await page.goto(`${BASE}/pricing`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Unlock Pro locally/i }).first().click();
await page.waitForTimeout(400);

for (const p of ["control", "jobs", "capacity", "incidents", "fabric", "power", "telemetry", "academy", "runbooks", "teams", "log", "settings"]) {
  await page.goto(`${BASE}/${p}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `/tmp/gp-${p}.png` });
}
await page.goto(`${BASE}/academy/t2-xid-79`, { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.screenshot({ path: "/tmp/gp-shift-detail.png" });
await page.goto(`${BASE}/runbooks/xid-79`, { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.screenshot({ path: "/tmp/gp-runbook.png" });

await browser.close();
console.log("errors:", errors.length);
if (errors.length) console.log(errors);
