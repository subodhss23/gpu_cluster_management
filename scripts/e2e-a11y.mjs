import { chromium } from "playwright";
const BASE="http://localhost:3025";
const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1440,height:900}});
await c.addInitScript(()=>{try{localStorage.setItem("goodput.tour.v1","done");}catch{}});
const p=await c.newPage();
const errors=[]; p.on("console",m=>m.type()==="error"&&errors.push(m.text()));
await p.goto(BASE,{waitUntil:"networkidle"});
await p.getByRole("button",{name:/Enter the demo fleet/i}).first().click();
await p.waitForURL("**/control");
await p.goto(`${BASE}/fleet`,{waitUntil:"networkidle"});
await p.locator(".node-tile").first().click();
await p.waitForTimeout(300);
const drawer = await p.locator("aside[aria-label^='Node']").count();
await p.keyboard.press("Escape");
await p.waitForTimeout(300);
const drawerAfter = await p.locator("aside[aria-label^='Node']").count();
console.log({drawer, drawerAfter});
// chart tooltip responds to hover
await p.goto(`${BASE}/control`,{waitUntil:"networkidle"});
await p.waitForTimeout(600);
const pulse = p.locator(".panel").filter({hasText:"Fleet pulse"}).first();
const box = await pulse.boundingBox();
if (box) await p.mouse.move(box.x + box.width * 0.5, box.y + 150);
await p.waitForTimeout(250);
const tips = await p.locator(".chart-tip").count();
console.log({tips});
// palette focus and escape
await p.keyboard.press("Control+k");
await p.waitForTimeout(300);
const activeInPalette = await p.evaluate(()=>Boolean(document.activeElement?.closest(".palette")));
await p.keyboard.press("Escape");
await p.waitForTimeout(200);
const paletteAfter = await p.locator(".palette").count();
console.log({activeInPalette, paletteAfter});
await b.close();
if(drawer!==1||drawerAfter!==0||!activeInPalette||paletteAfter!==0||tips!==1||errors.length){console.log(errors);process.exit(1);}
console.log("a11y interactions ok");
