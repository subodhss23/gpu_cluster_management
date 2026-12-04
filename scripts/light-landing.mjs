import { chromium } from "playwright";
const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1440,height:1000}});
await c.addInitScript(()=>{try{localStorage.setItem("goodput.theme","light");localStorage.setItem("goodput.tour.v1","done");}catch{}});
const p=await c.newPage();
await p.goto("http://localhost:3025/",{waitUntil:"networkidle"});
await p.waitForTimeout(700);
await p.screenshot({path:"/tmp/light-landing.png"});
await b.close();
