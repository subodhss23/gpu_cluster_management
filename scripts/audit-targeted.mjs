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
await p.goto(`${BASE}/pricing`,{waitUntil:"networkidle"});
await p.getByRole("button",{name:/Unlock Pro locally/i}).first().click();
await p.waitForTimeout(300);
for (const [path,name] of [["/fabric","fabric"],["/power","power"],["/incidents","incidents"],["/academy","academy"],["/fleet","fleet"]]) {
  await p.goto(BASE+path,{waitUntil:"networkidle"});
  await p.waitForTimeout(600);
  await p.screenshot({path:`/tmp/new-${name}.png`});
}
await b.close();
console.log("errors",errors.length);
