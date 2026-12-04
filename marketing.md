# GOODPUT — Marketing

**Version:** 1.0
**Date:** 2026-12-02
**Status:** Strategy for launch
**Related:** `prd.md` §2, `prompts.md` §12

---

## 1. Positioning

**Category:** AI infrastructure training simulator.
**One-liner:** *A fleet-operations simulator for AI infrastructure. Take a shift.*
**Positioning statement:**

> For engineers who need to operate AI infrastructure, GOODPUT is the only training product that puts you on shift inside a realistic GPU fleet console — 2,240 GPUs, live telemetry, real failure modes, real consequences. Courses teach vocabulary. GOODPUT teaches judgment.

**The wedge:** every other product in this space is a course, a video library, or a certification mill. GOODPUT is a *place to work*. That difference is visible in the first 15 seconds of the demo, which is why the landing page shows the actual simulation running, not a screenshot.

**The enemy:** passive learning and credential inflation. Not a competitor by name — a behavior. "You can't learn to run a fleet by watching someone else run one."

**Proof points:**
- 2,240 GPUs, 5 clusters, 3 sites, 6 teams — a scale you can't get in a lab.
- Failure modes calibrated to public reliability research (Meta's 4M-job analysis) and NVIDIA documentation.
- 12 shifts live, 40 planned, 105 hours, 3 certifications.
- Every shift ends with a handoff note you can actually show someone.
- Free demo, no email required.

**What we are not:** a Kubernetes course, a cloud certification, a model-training playground, a coding bootcamp.

---

## 2. Audience and targeting

### 2.1 Segments

| Segment | Size | Pain | Trigger | Where they are | Message |
|---|---|---|---|---|---|
| **A. Infra-curious IC** (primary) | Large | "I read the OpenAI/Meta infra posts and understand 70%." | Interview loop, promotion, new GPU project at work | r/sre, Hacker News, Lobsters, MLOps Community, Latent Space, LinkedIn | "Stop reading about fleets. Run one." |
| **B. AI infra team lead** (revenue) | Medium | Onboarding takes 3 months; seniors are the bottleneck. | New hire, new cluster, on-call rotation pain | LinkedIn, MLOps Community, SC/GTC, private Slack groups | "Onboard juniors without burning senior time or prod capacity." |
| **C. Career switcher** (volume) | Very large | "I can't get an infra job without infra experience." | Graduation, layoff, bootcamp completion | LinkedIn, YouTube, Discord, r/cscareerquestions, TikTok? (no) | "100 hours. Real shifts. Something to show." |
| **D. Platform/SRE adjacent** | Large | "GPUs are showing up in my cluster and I don't know what to do with them." | Company buys GPUs; K8s team inherits them | KubeCon, CNCF Slack, r/kubernetes, SREcon | "The GPU layer, without the hand-waving." |

### 2.2 Ideal customer profile (team)

- 50–2,000 person AI/ML company or AI platform team inside a larger company.
- 5–50 infra/ML platform engineers.
- Runs ≥ 64 GPUs (owned or cloud).
- Has an on-call rotation and a real onboarding cost.
- Feels the pain of "we can't let juniors touch the fleet."

**Buying committee:** Head of Infrastructure (economic buyer), Staff SRE/ML Platform lead (champion), L&D/People (budget wrangler). Objections: "we built our own docs," "our stack is different," "security review," "is this just a game?"

### 2.3 How to target them

**Content pull (primary, 60% of effort).** Write the answers to the questions this audience actually types:
- "XID 79 meaning" / "GPU fell off the bus"
- "how to drain a GPU node safely"
- "Slurm fairshare explained"
- "DCGM metrics explained"
- "GPU cluster management tools"
- "how to become an AI infrastructure engineer"
- "GPU utilization vs goodput"
- "what is a rail-optimized network"
- "how to run NCCL tests"
- "MTTF at 1,000 GPUs"

Format: one strong article + one interactive demo link + one "try this shift" CTA. No 3,000-word SEO sludge. Each article ends with a real ticket from the product.

**Community (20%).** Be useful, not promotional. Answer XID questions in r/sre and the MLOps Community. Post shift teardowns ("what actually happens when a leaf switch flaps") in GPU MODE, Latent Space, and EleutherAI Discords. Sponsor the newsletters this audience reads (SRE Weekly, MLOps Weekly, Latent Space) rather than generic dev ads.

**Founder-led (10%).** LinkedIn posts with real screenshots and real numbers. Build-in-public changelog. Short screen recordings of a shift going wrong, with the postmortem. No "excited to announce" posts.

**Events (5%).** SC (Supercomputing), NVIDIA GTC, KubeCon, AI Infra Summit, SREcon, MLOps World. Don't buy a booth at first — submit talks, run a "come run a shift" side event, collect emails.

**Outbound (5%).** Highly targeted, 50 emails/week max. Find team leads hiring "AI infrastructure engineer" or posting about GPU cluster pain. Offer a free team pilot (5 seats, 30 days) in exchange for feedback, not a testimonial.

**Partnerships.** Infra bootcamps and interview-prep programs (revenue share), cloud GPU providers (bundled training for new customers), AI infrastructure recruiters (candidate prep). No paid "accredited by" claims we can't substantiate.

### 2.4 Channels ranked by expected CAC

| Channel | CAC estimate | Time to signal | Notes |
|---|---|---|---|
| Organic search (long-tail XID/DCGM/fairshare) | $0–15 | 3–6 months | Highest compounding; start now |
| Community + founder posts | $0–20 | Immediate | Requires genuine participation |
| Newsletter sponsorships | $25–60 | 1–2 months | SRE Weekly, MLOps Weekly, Latent Space |
| LinkedIn ads (job-title targeted) | $40–90 | 2–4 weeks | Retarget demo visitors only |
| Conference talks | $50–150 | 3–9 months | Credibility > leads |
| Cold outbound | $60–120 | 2–4 weeks | Only for team tier |
| Referral | $10–30 | Ongoing | Give 1 month free, both sides |

---

## 3. Messaging

### 3.1 Message architecture

**Primary:** Somebody has to keep the GPUs honest.
**Supporting:** You learn the job by doing the job.
**Proof:** 2,240 GPUs. 12 shifts live, 40 planned. Real failure modes.
**Payoff:** A handoff note, a score, and a certificate that means what it says.

### 3.2 By segment

**A. Infra-curious IC**
> You've read the posts. You've never been on call for 2,240 GPUs.
> GOODPUT is a shift on a frontier cluster: drain nodes, chase XIDs, run a queue, survive a SEV1. 40 shifts. 100 hours. No videos.

**B. Team lead**
> Your juniors learn on production. That's the problem.
> GOODPUT is a sandbox that behaves like the real thing: 2,240 GPUs, real failure modes, scored shifts, and a handoff they have to write. Onboard in weeks, not quarters.

**C. Career switcher**
> "AI infrastructure engineer" is the job. This is the practice.
> 100 hours of simulated fleet operations, 3 certifications, and a shift log you can show. Start free.

**D. Platform/SRE**
> GPUs are in your cluster now. Here's the layer nobody documented.
> Telemetry, topology, thermals, fabric, and the queue politics — in a console you can break safely.

### 3.3 Objections and responses

| Objection | Response |
|---|---|
| "It's not our stack." | The concepts are the stack: XIDs, ECC, NVLink, IB rails, fairshare, MTTF. Custom fleet import is on the roadmap for Enterprise. |
| "It's a game." | It's a simulator. The score is a rubric, the artifact is a real handoff, and the failure model is calibrated to published reliability data. |
| "We have internal docs." | Docs teach the what. GOODPUT teaches the when and the tradeoff. Your docs don't let a junior preempt a 1,024-GPU run and see what breaks. |
| "Too expensive." | One hour of a senior engineer's onboarding time costs more than a month of GOODPUT. Team plan starts at 5 seats. |
| "No time." | Shifts are 20–35 minutes. Do one a week. The free tier is 5 shifts — start there. |
| "Certificate doesn't mean anything." | Agreed — most don't. Ours states exactly what it is: 100 hours of simulated fleet operations, scored. No "expert" claims. |

### 3.4 Copy bank

**Landing hero**
> Somebody has to keep the GPUs honest.
> A fleet-operations simulator for AI infrastructure. 2,240 GPUs, three sites, real failure modes. Take a shift.

**HN title options**
- Show HN: GOODPUT – a GPU fleet simulator for learning AI infrastructure
- Show HN: I built a 2,240-GPU fleet you can operate in a browser
- Show HN: Learn GPU cluster operations by surviving a fake on-call shift

**LinkedIn post**
> A 1,024-GPU pretraining job dies at 03:40 because one GPU fell off the bus.
> The queue refills. The checkpoint is 11 minutes old. Somebody has to decide whether to drain the node, requeue, or gamble.
> That decision is the job. We built a place to practice it.
> GOODPUT: a fleet-operations simulator. 2,240 GPUs, real XIDs, real consequences.
> Free demo, no signup. Link in comments.

**Cold email (team lead)**
Subject: your on-call rotation, but nobody gets paged
> Hi {name} — you're hiring AI infra engineers. The hard part isn't teaching XIDs; it's letting a junior make a call on a live fleet without risking a 1,024-GPU run.
> We built GOODPUT: a simulator of a 2,240-GPU fleet with real failure modes, scored shifts, and a handoff artifact. Teams use it to onboard before production.
> Want 5 free seats for a month? No deck, just the console. — {founder}

**X/Twitter thread hook**
> Every AI infra interview asks about "GPU cluster management."
> Nobody lets you touch one.
> So we built a 2,240-GPU fleet in the browser, with a queue, a pager, and XID 79. 🧵 (no emoji in product, fine in social)

**Paywall**
> Five shifts are free. The other thirty-five, the incident sims, and the certification are $29/month. Cancel whenever; the fleet won't take it personally.

---

## 4. Pricing and monetization

### 4.1 Plans

| Plan | Price | Includes | Target |
|---|---|---|---|
| **Free** | $0 | Demo fleet, read-only ops, 5 shifts, 6 runbooks, 1 handoff | Top of funnel, students |
| **Pro** | $29/mo or $290/yr | 12 shifts live + 28 shipping, incidents, capacity/telemetry/fabric/power depth, certifications, unlimited handoffs | Individual IC |
| **Team** | $79/seat/mo (min 5) | Pro + assigned paths, team analytics, shared reporting | Infra teams |
| **Enterprise** | Custom (from $15k/yr) | SSO/SCIM, custom fleet, private cohorts, invoice billing, support | Large orgs |

**Discounts:** annual = 2 months free; students 40% (verified); open-source maintainers 50%; team pilot 30 days free (5 seats).

### 4.2 Monetization strategy

1. **Subscriptions are the business.** Pro is the volume engine; Team is the margin engine. Target 70/30 revenue split by month 12.
2. **Enterprise is the expansion path.** Custom fleet import + SSO + private cohorts turn a $4k team deal into a $20k+ annual contract.
3. **Certification stays bundled.** Charging separately for exams cheapens the signal and adds friction. Exams are included in Pro/Team.
4. **No ads, no data sale, no affiliate spam.** The audience would smell it instantly.
5. **Future:** employer-paid seats (L&D budgets), bootcamp licensing, recruiting partnerships (opt-in, never pay-to-rank).

### 4.3 Unit economics targets

| Metric | Target |
|---|---|
| Pro ARPU | $29/mo |
| Team ARPU | $395/mo (5 seats) |
| Gross margin | ≥ 85% (hosting is light; sim is client-side) |
| CAC (blended) | ≤ $45 |
| Payback | ≤ 2 months |
| Pro churn | ≤ 5%/mo |
| LTV/CAC | ≥ 4× |

**Why margins are good:** the simulation runs in the browser. Server cost is auth, progress, and billing — a small container and a shared Postgres. 1,000 active learners is a rounding error in compute.

---

## 5. Funnel

```
Awareness   →  Content / community / talks / social
              ↓
Interest    →  Landing page with live mini-fleet (no signup)
              ↓
Activation  →  Enter demo → first shift started (< 10 min)
              ↓
Habit       →  Shift 2–5, handoff copied, return within 7 days
              ↓
Paywall     →  Shift 6 locked (honest, visible)
              ↓
Purchase    →  Stripe checkout ($29 / $290)
              ↓
Retention   →  Weekly shift, tier progress, certification
              ↓
Advocacy    →  Shared handoff, certificate, team referral
```

**Activation definition:** demo enter + first shift started within 10 minutes.
**North-star metric:** completed shifts per active learner per week.
**Instrumentation:** PostHog events per `technical_design.md` §8; funnel dashboard built in week 2 of launch.

### 5.1 Conversion levers (ethical)

- Show the locked curriculum with objectives (people buy outcomes).
- Let the demo reach the paywall in under 15 minutes.
- Put the handoff artifact front and center — it's the thing people want to keep.
- Annual plan visible, not preselected.
- No countdowns, no fake "only 3 spots," no forced email before demo.
- Exit-intent: none. If they leave, the product wasn't clear enough.

---

## 6. Launch plan

### Pre-launch (now → T-2 weeks)

- [ ] Publish 5 SEO articles (XID 79, DCGM metrics, fairshare, rail-optimized fabric, "become an AI infra engineer").
- [ ] Build an email list with a single CTA: "Get a free shift when we launch."
- [ ] Post 3 build-in-public threads with real screenshots (not mockups).
- [ ] Line up 10 design partners (team leads) for the pilot.
- [ ] Record 3 short shift videos (60–90s, no voiceover hype; captions).
- [ ] Prepare HN/Reddit posts, but do not astroturf.

### Launch week

- **Day 1:** Show HN + r/sre + r/MachineLearning + LinkedIn. Same day, email list.
- **Day 2:** MLOps Community + Latent Space Discord + GPU MODE. Answer every comment.
- **Day 3:** Publish "The 4 a.m. rule" essay (a real shift teardown) on the blog.
- **Day 4:** Team pilot outreach (50 emails).
- **Day 5:** Retrospective post with real numbers (signups, shifts started, where people dropped).
- **Product Hunt:** optional, week 2, not the primary channel for this audience.

### Post-launch (90 days)

- Weekly shift teardown (blog + social).
- Biweekly "office hours" where a founder runs a shift live.
- First customer case study by day 45 (team pilot).
- SEO cluster expansion: 2 articles/week for 12 weeks.
- Conference talk submissions (SC, GTC, KubeCon, SREcon).
- Referral program at day 60, after retention is proven.

### Launch goals (90 days)

| Metric | Target |
|---|---|
| Demo entries | 5,000 |
| Activated (first shift started) | 1,500 |
| Free → Pro | 150 |
| Team pilots | 10 |
| Paying team accounts | 3 |
| MRR | $6k |
| Email list | 3,000 |

---

## 7. Competitive landscape

| Alternative | What it is | Why GOODPUT wins |
|---|---|---|
| Video courses / Coursera / Udemy | Passive, generic | You do the work; the fleet pushes back |
| NVIDIA DLI | Vendor training, narrow | Vendor-neutral ops, multi-team, multi-cluster, incident command |
| Linux Foundation / cloud certs | Credential mills | Scored shifts + handoff artifact; honest certificate |
| Internal onboarding docs | Static, senior-dependent | Safe practice, repeatable, graded, no prod risk |
| Home lab / cloud credits | Expensive, no guidance | 2,240 GPUs for $0; scenarios designed by operators |
| "GPU mode" Discords | Great for kernels | GOODPUT is fleet ops, not kernel optimization |
| Building your own sim | Months of work | Content + failure model + curriculum already done |

**Moat:** content depth (40 shifts, 18 runbooks, failure taxonomy), the quality of the simulation, and the design/voice. Code can be copied; a curriculum that experts respect cannot be assembled in a weekend.

---

## 8. Brand and content rules

- **No hype.** No "revolutionary," "game-changing," "unlock your potential."
- **Show the product.** Screenshots of the actual console, never abstract illustrations.
- **Numbers or nothing.** "2,240 GPUs," "40 shifts," "100 hours," not "massive scale."
- **Respect the audience.** They can tell when a marketer wrote about XIDs.
- **One joke per page, maximum.** Dry, never at the learner's expense.
- **Accessibility in marketing too:** captions on videos, alt text on screenshots, readable contrast.

---

## 9. Metrics dashboard (weekly)

Acquisition: sessions by channel, demo enter rate, email capture.
Activation: demo → first shift, time to first shift, first-shift completion.
Engagement: shifts/week, handoff copy rate, runbook opens, return D7.
Monetization: paywall views, checkout starts, conversion, MRR, ARPU, churn.
Referral: share rate, certificate shares, team invites.
Content: article → demo conversion, keyword rankings for 20 target terms.

If activation < 40%, fix onboarding before spending on ads. If D7 < 25%, fix the first five shifts before scaling content. If paywall conversion < 3%, fix the value story before discounting.

---

## 10. Risks

| Risk | Mitigation |
|---|---|
| Audience sees it as a game | Lead with realism; expert reviews; publish sources; no cartoon UI |
| "I can learn this free on YouTube" | YouTube can't simulate a fleet or grade a decision; demo proves it in 5 minutes |
| Team sales cycle is slow | Start with individual Pro; land-and-expand via champions; pilot offer |
| Google OAuth friction | Demo mode, magic link later |
| Content treadmill | Shift schema + authoring guide; reuse patterns; customer-authored scenarios later |
| Copycats | Move fast on curriculum depth and brand; the community knows who built it first |
| Overclaiming certificate | Explicit wording: "100 hours of simulated fleet operations," never "expert" |

---

## 11. The one-sentence brief for anyone joining marketing

> Make AI infrastructure operators feel seen, give them a place to practice, and never lie to them about what a certificate means.
