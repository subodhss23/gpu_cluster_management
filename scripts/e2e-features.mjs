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
await p.waitForTimeout(700);

// risk radar visible
const radar = await p.getByText("Risk radar").count();
await p.screenshot({path:"/tmp/feature-control.png"});

// shift brief
await p.getByRole("button",{name:/Shift brief/i}).click();
await p.waitForTimeout(300);
const brief = await p.getByRole("dialog",{name:"Shift brief"}).count();
await p.screenshot({path:"/tmp/feature-brief.png"});
await p.getByRole("button",{name:"Close brief"}).click();

// search a node
await p.keyboard.press("Control+k");
await p.waitForTimeout(300);
await p.locator(".palette input").fill("n041");
await p.waitForTimeout(300);
const nodeResult = await p.getByText("bullrun-n041", {exact:true}).count();
await p.keyboard.press("Enter");
await p.waitForURL(/\/fleet\?node=/,{timeout:10000});
await p.waitForTimeout(400);
const drawer = await p.locator("aside[aria-label^='Node']").count();
await p.screenshot({path:"/tmp/feature-search-node.png"});

// risk filter
await p.goto(`${BASE}/fleet?risk=1`,{waitUntil:"networkidle"});
await p.waitForTimeout(400);
const riskNodes = await p.locator(".node-tile").count();
console.log({riskNodes});

// search a job
await p.keyboard.press("Escape");
await p.goto(`${BASE}/control`,{waitUntil:"networkidle"});
await p.keyboard.press("Control+k");
await p.waitForTimeout(300);
await p.locator(".palette input").fill("atlas-meridian4-rl");
await p.waitForTimeout(300);
await p.keyboard.press("Enter");
await p.waitForURL(/\/jobs\?job=/,{timeout:10000});
await p.waitForTimeout(400);
const jobDetail = await p.getByText("atlas-meridian4-rl-405b").count();

await b.close();
console.log({radar,brief,nodeResult,drawer,jobDetail,errors:errors.length});
if(!radar||!brief||!nodeResult||!drawer||!jobDetail||riskNodes===0||errors.length){console.log(errors);process.exit(1);}
console.log("features ok");
