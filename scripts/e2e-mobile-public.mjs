import { chromium } from "playwright";
const BASE="http://localhost:3025";
const b=await chromium.launch();
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await c.addInitScript(()=>{try{localStorage.setItem("goodput.tour.v1","done");}catch{}});
const p=await c.newPage();
const errors=[]; p.on("console",m=>m.type()==="error"&&errors.push(m.text()));
for (const path of ["/","/pricing","/signin"]) {
  await p.goto(BASE+path,{waitUntil:"networkidle"});
  await p.waitForTimeout(500);
  const info=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(path, info.sw, info.iw, info.sw<=info.iw+1?"ok":"OVERFLOW");
  await p.screenshot({path:`/tmp/mobile-${path.replaceAll("/","-")||"home"}.png`});
}
await p.goto(BASE,{waitUntil:"networkidle"});
await p.getByRole("button",{name:/Enter the demo fleet/i}).first().click();
await p.waitForURL("**/control");
for (const path of ["/fleet","/academy/t0-badge-in","/runbooks/xid-79"]) {
  await p.goto(BASE+path,{waitUntil:"networkidle"});
  await p.waitForTimeout(500);
  const info=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(path, info.sw, info.iw, info.sw<=info.iw+1?"ok":"OVERFLOW");
  await p.screenshot({path:`/tmp/mobile-${path.replaceAll("/","-")}.png`});
}
await b.close();
console.log("errors",errors.length);
