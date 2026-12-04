import { chromium } from "playwright";
const BASE="http://localhost:3025";
const pages=["control","fleet","jobs","capacity","incidents","fabric","power","telemetry","academy","runbooks","log","teams","settings"];
const browser=await chromium.launch();
const errors=[];
for (const theme of ["dark","light"]) {
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  await ctx.addInitScript((t)=>{try{localStorage.setItem("goodput.tour.v1","done");localStorage.setItem("goodput.theme",t);}catch{}}, theme);
  const p=await ctx.newPage();
  p.on("console",m=>m.type()==="error"&&errors.push(`${theme}: ${m.text()}`));
  p.on("pageerror",e=>errors.push(`${theme}: ${e.message}`));
  await p.goto(BASE,{waitUntil:"networkidle"});
  await p.getByRole("button",{name:/Enter the demo fleet/i}).first().click();
  await p.waitForURL("**/control",{timeout:20000});
  await p.goto(`${BASE}/pricing`,{waitUntil:"networkidle"});
  await p.getByRole("button",{name:/Unlock Pro locally/i}).first().click();
  await p.waitForTimeout(300);
  for (const page of pages) {
    await p.goto(`${BASE}/${page}`,{waitUntil:"networkidle"});
    await p.waitForTimeout(600);
    await p.screenshot({path:`/tmp/audit-${theme}-${page}.png`});
  }
  await ctx.close();
}
await browser.close();
console.log("errors",errors.length, errors.slice(0,5));
