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

// unlock Pro (dev-only cookie)
await page.goto(`${BASE}/pricing`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Unlock Pro locally/i }).first().click();
await page.waitForTimeout(500);

await page.goto(`${BASE}/academy/t2-xid-79`, { waitUntil: "networkidle" });
const body = await page.locator("body").innerText();
console.log("pro shift unlocked:", body.includes("Start shift"));
await page.getByRole("button", { name: /Start shift/i }).click();
await page.waitForURL("**/control", { timeout: 15000 });
await page.waitForTimeout(3500);

// go to fleet, find the node, drain it
await page.getByRole("link", { name: "Fleet", exact: true }).click();
await page.waitForURL("**/fleet", { timeout: 10000 });
await page.getByLabel("Search nodes").fill("bullrun-n041");
await page.waitForTimeout(400);
await page.locator(".node-tile").first().click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Drain", exact: true }).click();
await page.getByRole("button", { name: "Drain node", exact: true }).click();
await page.waitForTimeout(500);
await page.getByRole("button", { name: "Close node drawer" }).click();

// ack the XID 79 alert
await page.getByRole("link", { name: "Mission Control", exact: true }).click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Ack", exact: true }).first().click();
await page.waitForTimeout(1200);

const strip = await page.locator(".shift-strip").innerText();
console.log("strip:", strip.replace(/\n/g, " | ").slice(0, 180));
const score = Number((strip.match(/(\d{2,3})\/100/) || [])[1] || 0);
console.log("score:", score);
await page.screenshot({ path: "/tmp/goodput-diagnosis.png" });

await browser.close();
console.log("console errors:", errors.length);
if (errors.length) { console.log(errors); process.exit(1); }
if (score < 70) process.exit(2);
console.log("diagnosis shift passed");
