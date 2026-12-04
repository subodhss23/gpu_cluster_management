import { chromium } from "playwright";
const BASE="http://localhost:3025";
const b=await chromium.launch();
for (const w of [768,1024,1280]) {
  const c=await b.newContext({viewport:{width:w,height:900}});
  await c.addInitScript(()=>{try{localStorage.setItem("goodput.tour.v1","done");}catch{}});
  const p=await c.newPage();
  await p.goto(BASE,{waitUntil:"networkidle"});
  await p.getByRole("button",{name:/Enter the demo fleet/i}).first().click();
  await p.waitForURL("**/control");
  await p.waitForTimeout(500);
  const info=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,header:document.querySelector("header")?.getBoundingClientRect().width}));
  console.log(w, info);
  await p.screenshot({path:`/tmp/width-${w}.png`});
  await c.close();
}
await b.close();
