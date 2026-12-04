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

// start Badge In
await page.goto(`${BASE}/academy/t0-badge-in`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Start shift/i }).click();
await page.waitForURL("**/control", { timeout: 15000 });

// visit all five clusters via in-app navigation
await page.getByRole("link", { name: "Fleet", exact: true }).click();
await page.waitForURL("**/fleet", { timeout: 10000 });
for (const name of ["BULL RUN", "OCCOQUAN", "DONNER", "RUBICON", "SHANNON"]) {
  await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(250);
}
// inspect one node
await page.locator(".node-tile").first().click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Close node drawer" }).click();

// back to control and ack an alert
await page.getByRole("link", { name: "Mission Control", exact: true }).click();
await page.waitForURL("**/control", { timeout: 10000 });
const ack = page.getByRole("button", { name: "Ack", exact: true }).first();
await ack.click();
await page.waitForTimeout(800);

const strip = await page.locator(".shift-strip").innerText();
console.log("shift strip:", strip.replace(/\n/g, " | ").slice(0, 160));
const completed = /complete/i.test(strip);
console.log("completed:", completed);

await page.screenshot({ path: "/tmp/goodput-shift-complete.png" });

// log handoff
await page.goto(`${BASE}/log`, { waitUntil: "networkidle" });
const log = await page.locator("body").innerText();
console.log("handoff visible:", log.includes("Shift handoff"));
await page.screenshot({ path: "/tmp/goodput-log.png" });

// paywall
await page.goto(`${BASE}/academy/t2-xid-79`, { waitUntil: "networkidle" });
const locked = await page.locator("body").innerText();
console.log("paywall visible:", locked.includes("Unlock the rest of the fleet"));

await browser.close();
console.log("console errors:", errors.length);
if (!completed) process.exit(2);
if (!log.includes("Shift handoff")) process.exit(3);
if (!locked.includes("Unlock the rest of the fleet")) process.exit(4);
if (errors.length) { console.log(errors); process.exit(5); }
console.log("shift flow passed");
