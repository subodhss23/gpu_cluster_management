const BASE = process.env.BASE_URL || "http://localhost:3025";

const checks = [];
const add = (name, ok, detail = "") => checks.push({ name, ok, detail });

async function main() {
  const home = await fetch(BASE);
  const homeText = await home.text();
  add("GET /", home.ok && homeText.includes("Somebody has to keep the"), String(home.status));
  add("landing has live panel", homeText.includes("BULL RUN") && homeText.includes("Fleet util"));


  const health = await fetch(`${BASE}/api/health`);
  const healthJson = await health.json();
  add("GET /api/health", health.ok && healthJson.plan === "free", JSON.stringify(healthJson));

  const unlock = await fetch(`${BASE}/api/auth/demo`, { method: "POST", redirect: "manual" });
  const raw = unlock.headers.getSetCookie?.() ?? [];
  const cookie = raw.map((c) => c.split(";")[0]).join("; ");
  add("POST /api/auth/demo", (unlock.status === 307 || unlock.status === 303) && cookie.includes("goodput_demo"), String(unlock.status));

  for (const [path, marker] of [
    ["/control", "Mission Control"],
    ["/fleet", "bullrun-n001"],
    ["/jobs", "Jobs &amp; Queues"],
    ["/capacity", "Capacity"],
    ["/incidents", "Incidents"],
    ["/fabric", "Fabric"],
    ["/power", "Power &amp; Cooling"],
    ["/telemetry", "Telemetry"],
    ["/academy", "Badge In"],
    ["/runbooks", "XID 79"],
    ["/log", "Shift Log"],
    ["/teams", "Teams &amp; Quotas"],
    ["/settings", "Settings"],
  ]) {
    const res = await fetch(`${BASE}${path}`, { headers: { cookie } });
    const text = await res.text();
    add(`GET ${path}`, res.ok && text.includes(marker), `${res.status}${text.includes(marker) ? "" : " marker missing"}`);
  }

  const locked = await fetch(`${BASE}/academy/t2-xid-79`, { headers: { cookie } });
  const lockedText = await locked.text();
  add("locked shift is gated", locked.ok && lockedText.includes("Unlock the rest of the fleet") && !lockedText.includes("PCIe replay counter on the same node is climbing"), String(locked.status));

  for (const c of checks) console.log(`${c.ok ? "ok  " : "FAIL"} ${c.name}${c.detail ? ` (${c.detail})` : ""}`);
  const failed = checks.filter((c) => !c.ok);
  if (failed.length) {
    console.error(`${failed.length} smoke check(s) failed`);
    process.exit(1);
  }
  console.log("smoke passed");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
