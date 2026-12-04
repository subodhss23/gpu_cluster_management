import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:3025";
const errors = [];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => { try { localStorage.setItem("goodput.tour.v1", "done"); } catch {} });
const page = await context.newPage();
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
});
page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));

async function step(name, fn) {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (e) {
    console.log(`FAIL ${name}: ${e.message.split("\n")[0]}`);
    errors.push(`${name}: ${e.message.split("\n")[0]}`);
  }
}

await step("landing renders", async () => {
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.getByText("Somebody has to keep the").first().waitFor({ timeout: 10000 });
});

await step("demo entry", async () => {
  await page.getByRole("button", { name: /Enter the demo fleet/i }).first().click();
  await page.waitForURL("**/control", { timeout: 20000 });
  await page.getByText("Fleet health").first().waitFor({ timeout: 15000 });
});

await step("clock ticks", async () => {
  const clock = page.locator("header .mono").filter({ hasText: /2031-/ }).first();
  const a = await clock.innerText();
  await page.waitForTimeout(2200);
  const b = await clock.innerText();
  if (a === b) throw new Error(`clock did not move: ${a}`);
});

await page.screenshot({ path: "/tmp/goodput-control.png", fullPage: false });

await step("fleet renders 280 nodes", async () => {
  await page.goto(`${BASE}/fleet`, { waitUntil: "networkidle" });
  await page.waitForSelector(".node-tile", { timeout: 15000 });
  const n = await page.locator(".node-tile").count();
  if (n !== 280) throw new Error(`expected 280 node tiles, got ${n}`);
});

await step("node drawer + drain", async () => {
  await page.locator(".node-tile").first().click();
  await page.getByRole("button", { name: "Drain", exact: true }).click();
  await page.getByRole("button", { name: "Drain node", exact: true }).click();
  await page.waitForTimeout(600);
});
await page.screenshot({ path: "/tmp/goodput-fleet.png", fullPage: false });

await step("academy lists shifts", async () => {
  await page.goto(`${BASE}/academy`, { waitUntil: "networkidle" });
  await page.getByText("Badge In").first().waitFor({ timeout: 15000 });
});

await step("shift starts", async () => {
  await page.goto(`${BASE}/academy/t0-badge-in`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Start shift/i }).click();
  await page.waitForURL("**/control", { timeout: 15000 });
  await page.getByText("Badge In").first().waitFor({ timeout: 15000 });
});

await step("mobile control", async () => {
  const m = await context.newPage();
  await m.setViewportSize({ width: 390, height: 844 });
  await m.goto(`${BASE}/control`, { waitUntil: "networkidle" });
  await m.waitForTimeout(1200);
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await m.screenshot({ path: "/tmp/goodput-mobile.png", fullPage: false });
  await m.close();
  if (overflow) throw new Error("horizontal overflow at 390px");
});

await browser.close();
if (errors.length) {
  console.log("\nERRORS:");
  for (const e of errors) console.log(" -", e);
  process.exit(1);
}
console.log("\nall checks passed");
