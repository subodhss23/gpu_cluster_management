# GOODPUT — Design System "Cold Aisle"

**Version:** 1.0
**Date:** 2026-12-02
**Status:** Approved for build
**Related:** `prompts.md` §11–12, `prd.md`, `technical_design.md`

---

## 1. Concept

A well-run AI facility at 2 a.m. The lights are low. The only bright things are status LEDs and one sodium-amber work light over the console. The air is cold, the fans are loud, and the person at the keyboard has done this before.

GOODPUT should feel like the tool that person built for themselves: dense, quiet, precise, and a little bit funny in the margins. Not a cyberpunk fantasy. Not a SaaS admin panel with a GPU icon pasted on. The visual reference is a mix of flight-test instrumentation, a rack aisle, and a terminal multiplexer.

**Three words:** instrumented, calm, exact.

**Not:** neon, glassy, playful, gradient-heavy, purple.

---

## 2. Brand

- **Wordmark:** `GOODPUT` in Instrument Sans 600, tracking `-0.03em`. Optional lockup: `GOODPUT // MERIDIAN COMPUTE OPS` with the suffix in 10px mono, muted, uppercase.
- **Mark:** three stacked bars of unequal height (a utilization chart), cut by one hairline horizontal rule. Reads at 16px. Single color. No GPU chip icon.
- **Tagline:** *Keep the fleet honest.*
- **Favicon:** amber bars on ink, 32px and 16px variants.
- **Voice:** see `prompts.md` §12. The design must leave room for it: short headlines, micro-labels, no marketing fluff inside the console.

---

## 3. Tokens

### 3.1 Color

```css
:root {
  /* surfaces */
  --ink:        #0A0C0D;
  --surface:    #111517;
  --raised:     #171C1F;
  --overlay:    #1D2427;
  --hairline:   #242C2F;
  --hairline-strong: #334044;

  /* text */
  --text:       #E9EEEB;
  --text-muted: #93A19C;
  --text-faint: #5B6A65;
  --text-inverse: #0A0C0D;

  /* brand */
  --sodium:     #FFB547;
  --sodium-dim: #C7862F;
  --sodium-ink: #1A1206;
  --cool:       #5CC8C2;
  --cool-dim:   #2F7C78;

  /* status */
  --ok:         #45D08A;
  --warn:       #FFB547;
  --crit:       #FF5D5D;
  --info:       #7FA8FF;
  --violet:     #B69CFF;

  /* chart series (ordered, never cycled randomly) */
  --series-1: #FFB547;
  --series-2: #5CC8C2;
  --series-3: #7FA8FF;
  --series-4: #45D08A;
  --series-5: #B69CFF;
  --series-6: #E0708C;

  /* tints for fills at 8–12% */
  --sodium-a08: rgb(255 181 71 / 0.08);
  --crit-a08:   rgb(255 93 93 / 0.08);
}
```

Rules:
- **Amber is action and attention, not decoration.** Active nav, primary button, focus ring, selected row, live accents. If everything is amber, nothing is.
- **Crit red is only for failure/critical.** Never for brand.
- **Status always pairs color with an icon or label.** `▲ temp`, `✕ XID`, `● healthy`.
- Gradients: only chart area fills at 6–8%. No gradient buttons, text, or backgrounds.
- No pure `#000` or `#FFF`.

### 3.2 Typography

| Role | Family | Weight | Size / line | Tracking |
|---|---|---|---|---|
| Hero | Instrument Sans | 600 | 56 / 60 | −0.03em |
| H1 | Instrument Sans | 600 | 40 / 44 | −0.025em |
| H2 | Instrument Sans | 600 | 28 / 34 | −0.02em |
| H3 | Instrument Sans | 600 | 20 / 26 | −0.01em |
| Lead | Instrument Sans | 400 | 16 / 24 | 0 |
| Body | Instrument Sans | 400 | 14 / 21 | 0 |
| Body small | Instrument Sans | 400 | 13 / 19 | 0 |
| Table | Instrument Sans | 400 | 12 / 16 | 0 |
| Meta | JetBrains Mono | 400 | 11 / 14 | 0.02em |
| Micro-label | Instrument Sans | 500 | 10 / 12 | 0.08em, uppercase |
| Metric | JetBrains Mono | 500 | 24 / 28 | −0.02em |
| Metric large | JetBrains Mono | 500 | 40 / 40 | −0.02em |

- Numbers: `font-variant-numeric: tabular-nums slashed-zero;` everywhere.
- Sentence case for headings. Uppercase only for micro-labels and status chips.
- Max line length 72ch for prose; console copy can run denser.

### 3.3 Spacing

4px base: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Card padding: 16 (dense) / 20 (default) / 24 (marketing).
- Section gap: 24. Page gutter: 24 (mobile), 32 (≥1440).
- Grid gap: 16. Table cell: 12 horizontal, 10 vertical.

### 3.4 Radius, border, elevation

| Token | Value | Use |
|---|---|---|
| `--r-xs` | 2px | Chips, tags |
| `--r-sm` | 4px | Buttons, inputs |
| `--r-md` | 6px | Cards, panels |
| `--r-lg` | 10px | Drawers, modals |
| `--r-full` | 999px | Status dot only |

- Borders: 1px `--hairline`. Cards do not cast shadows.
- Shadow only for overlays: `0 12px 32px rgb(0 0 0 / .45), 0 0 0 1px var(--hairline)`.
- No inner shadows, no glass blur, no noise textures inside the console.

### 3.5 z-index

`base 0 · sticky 10 · dropdown 20 · drawer 40 · modal 50 · toast 60 · palette 70 · tour 80`.

---

## 4. Layout

### 4.1 App shell

```
┌────────────────────────────────────────────────────────────┐
│ Shift bar 56px: brand · sim clock · speed · env · alerts   │
├──────────┬─────────────────────────────────────────────────┤
│ Sidebar  │  Page header (title, meta, actions)   56–72px   │
│ 240px    │  ─────────────────────────────────────────────  │
│          │  Content, 12-col grid, 16px gap, 24–32px gutter │
│          │                                                 │
└──────────┴─────────────────────────────────────────────────┘
```

- Sidebar: sections with 10px uppercase labels; items 34px tall; icon 18px + 13px label; active item has a 2px sodium left rail and `raised` background.
- Collapsed (64px): icons only with tooltips; preference persisted.
- Content max-width: none below 1920; beyond that, center at 1760 with gutters.
- Page header: title 20/26, one-line description in muted 13px, actions right-aligned. Sticky under shift bar on scroll.

### 4.2 Grid usage

| Screen | Composition |
|---|---|
| Mission Control | 8 KPIs (2×4 or 4×2), pulse 8 cols + attention 4, 3 cluster cards, freeing 5 + feed 4 + shift 3 |
| Fleet | full-width toolbar, rack grid 3–4 cols, drawer overlay 480 |
| Jobs | 3-pane: 280 / fluid / 360 |
| Capacity | 2-col top (forecast 8 / headroom 4), full-width freeing, 2-col fragmentation/quota |
| Incidents | board 3-col; room = content 8 / context 4 |
| Fabric | topology full width, then 2-col tables |
| Power | site gauges 3-col, heatmap full, 2-col thermals/energy |
| Telemetry | query bar full, chart 8 + stats 4, catalog full |
| Academy | path 8 + progress 4 (sticky) |
| Runbooks | list 4 + detail 8 on desktop; stacked on mobile |

### 4.3 Responsive

- **≥1280:** full shell, 3-pane layouts.
- **1024–1279:** sidebar icon rail, some 3-pane becomes 2-pane.
- **768–1023:** sidebar overlay, tables scroll, charts full width, drawers full height.
- **<768:** bottom nav (Control, Fleet, Jobs, Incidents, Academy), shift bar condenses (clock + bell + menu), cards stack, tables become card lists, node drawer becomes a full-screen sheet. Minimum touch target 40px.
- No horizontal page scroll. Data tables get an inner scroll container with a right-edge fade.

---

## 5. Components

All components live in `components/ui`, are typed, forward refs where relevant, and own their a11y.

### 5.1 Core

| Component | Spec | States |
|---|---|---|
| `Button` | 32/36px; primary (sodium), secondary (hairline), ghost, danger; icon slot | default/hover/active/focus/disabled/loading |
| `IconButton` | 32px square, 18px icon | same + tooltip |
| `Card` | surface, 1px hairline, 6px radius, optional header | default/selected/alert |
| `Panel` | Card variant with header actions and scroll body | — |
| `Stat` | label 10px uppercase, metric mono 24, delta, sparkline | positive/negative/neutral |
| `Chip` | 20px tall, 2px radius, optional dot/icon | 7 statuses |
| `Badge` | count or label, mono | — |
| `Tabs` | underline 2px sodium; keyboard arrows | — |
| `Table` | sticky header, 40px rows, sortable, selectable, virtualized | empty/loading/error |
| `Drawer` | right, 480px, overlay, focus trap, esc | — |
| `Dialog` | centered, 480–560, destructive variant | — |
| `Toast` | bottom-right, 360px, 3 max, action/undo | success/error/info |
| `Field` | label, hint, error, prefix/suffix, 32px | default/focus/error/disabled |
| `Select` | native on mobile, custom listbox desktop | — |
| `Tooltip` | 250ms delay, 8px offset, mono for values | — |
| `Skeleton` | shimmering? No: static pulse 1.2s, `prefers-reduced-motion` off | — |
| `EmptyState` | icon + headline + body + action, max 360px | — |
| `Progress` | 4px track, sodium fill | — |
| `SegmentedControl` | 28px, for 1×/4×/12× | — |
| `CommandPalette` | 560px, grouped results, keyboard | — |
| `Avatar` | 24/28px, initials fallback | — |
| `KeyHint` | `⌘K` in mono, 18px tall | — |

### 5.2 Domain components

| Component | Notes |
|---|---|
| `NodeTile` | 8 GPU LEDs in a 4×2 grid, state stripe, node id micro-label; 56×44 default, 72×56 large; hover → tooltip, click → drawer |
| `GpuLed` | 6×6 (grid), 8×8 (large); state fill + 1px inset ring; `title` for SR |
| `RackGrid` | wraps 4–8 NodeTiles with rack label and power bar |
| `ClusterCard` | health ring, util, free, hottest GPU, 64-LED mini wall |
| `SimClock` | `2031-03-14 02:41:07` mono; UTC label; speed control adjacent |
| `AlertRow` | severity chip, entity, signal, age, ack; 44px |
| `EventFeed` | mono 11px, timestamp, type color, message; pause on hover |
| `Sparkline` | 80×24, last dot, no axes |
| `AreaChart` | 1.5px stroke, 7% fill, crosshair, tooltip |
| `StackedArea` | cluster colors, legend toggles |
| `BarChart` | vertical/horizontal, 2px gap, no radius |
| `Heatmap` | 10px cells, 2px gap, 4-stop legend |
| `RingGauge` | 3px track, 6px value, centered mono |
| `TopologyMap` | SVG spine/leaf/rail; link health color; pan/zoom optional |
| `GangMap` | nodes × GPUs allocation grid |
| `FreeingTicker` | departures rows, mono countdown |
| `Timeline` | vertical rail, dot per event, sticky time labels |
| `RunbookStep` | checkbox, title, detail, optional action button |
| `ShiftStrip` | objectives, timer, hint, pause |
| `PaywallCard` | locked content, price, CTA, "what you get" |
| `ScoreRing` | 0–100, grade label |
| `CodeBlock` | mono 12, copy button, no syntax color except comments |

### 5.3 States checklist (every screen)

- Loading: skeleton matching final layout, not a spinner.
- Empty: explains why it's empty and what to do; in voice.
- Error: what failed, what still works, retry.
- Degraded: banner when telemetry is stale or a subsystem is down.
- Partial: permissions/entitlement hide actions, not data.

---

## 6. Charts

No chart library. `d3-scale`, `d3-shape`, and ~600 lines of primitives.

### 6.1 Common rules

- Horizontal grid only, `--hairline` at 55%, 1px dashed 2/4.
- Axis labels 10px mono, `--text-faint`; no axis lines.
- Tooltip: `--raised`, 1px border, 10px radius, crosshair 1px dashed; title = sim time, rows = series + value.
- Legend: 8px dot + 11px label; click toggles; disabled = 40% opacity.
- Empty series: flat dashed line at 0 with "no data" label, not a broken chart.
- Animation: only on mount (200ms draw) and on value change for bars (height transition 120ms). No re-animation every tick.
- Every chart has `role="img"` + `aria-label` summary and a hidden `<table>` fallback toggled by "Data" in the panel header.

### 6.2 Sizes

| Chart | Height | Notes |
|---|---|---|
| Sparkline | 24 | 80–120 wide |
| KPI trend | 32 | 120 wide |
| Fleet pulse | 220 | full width |
| Cluster util | 120 | card |
| Power 24h | 180 | site |
| Heatmap | 160–320 | cells 10 + 2 gap |
| Ring gauge | 96 | 3px/6px |
| Topology | 420 | viewBox 960×420 |
| Timeline | auto | rail 2px |

### 6.3 Color usage

- Series order fixed: sodium, cool, info, ok, violet, rose. Never random.
- Utilization: sodium. Temperature: gradient stops `ok → warn → crit` (discrete, not smooth rainbow). Power: cool. Errors: crit.
- Heatmap thresholds are explicit and labeled; no "rainbow" scales.

---

## 7. Iconography

- `lucide-react`, 1.5px stroke, 16/18/20px.
- Domain icons: `Cpu` (GPU), `Server` (node), `Network` (fabric), `Thermometer`, `Zap`, `HardDrive`, `ListTree` (queue), `Siren`, `BookOpen`, `GraduationCap`, `Gauge`, `Activity`, `Terminal`, `Command`.
- Status: `CircleCheck`, `TriangleAlert`, `CircleX`, `CircleDot`, `Loader`.
- No emoji in product UI. No filled icons except the logo.

---

## 8. Motion

| Interaction | Duration | Easing |
|---|---|---|
| Hover/focus color | 120ms | ease-out |
| Button press | 80ms | ease-out |
| Drawer/modal | 180ms | cubic-bezier(.2,.8,.2,1) |
| Toast in | 160ms | ease-out |
| Number roll | 200ms | ease-out |
| Chart mount draw | 240ms | ease-out |
| LED state change | 120ms | linear |
| Alert pulse | 2s ×3 | ease-in-out |
| Academy cable advance | 400ms | ease-out |

- No spring, bounce, parallax, or scroll-triggered reveals.
- `prefers-reduced-motion: reduce` → durations 0, pulses off, number roll instant.
- Never animate layout properties; transform/opacity only.

---

## 9. Delight (purposeful)

1. **⌘K palette** with real actions and entity previews.
2. **LED wall** that looks like an aisle from above; hover reveals a GPU.
3. **Departures board** with live countdowns.
4. **Terminal feed** that pauses when you read it.
5. **Blast-radius overlay** that dims the world and lights the path.
6. **Handoff generator** that produces Slack-ready mrkdwn.
7. **Greybeard hints** with a voice, not a chatbot.
8. **XID cards** with the real NVIDIA meaning.
9. **Cost ticker** that makes GPU-hours visceral.
10. **Rail heatmap** that makes a bad leaf obvious.
11. **Checkpoint storm** at `:00` — the fleet visibly hiccups.
12. **Custom 404** with a fleet joke.

These are the only "extra" moments. Everything else is quiet.

---

## 10. Copy in the UI

- Micro-labels: `FLEET HEALTH`, `QUEUE P95`, `ETTR 24H`, `POWER`, `COST TODAY`.
- Buttons: verb-first, specific. `Drain node`, `Requeue job`, `Copy handoff`, `Ack alert`.
- Confirmations state consequences in numbers, not adjectives.
- Empty states are honest and occasionally dry. Never "Oops!".
- Paywall is plain. No countdown timers, no fake discounts.
- Errors: what failed, what still works, what to do. No blame.

Full calibration set: `prompts.md` §12.

---

## 11. Accessibility

- Contrast: text ≥ 4.5:1, large text ≥ 3:1, UI boundaries ≥ 3:1. Amber on ink passes for large text and UI; body text uses `--text`.
- Focus: 2px sodium ring with 2px offset; never removed.
- Keyboard: all interactive elements reachable; dialogs trap focus and restore on close; palette arrows/enter; tables support row focus.
- Semantics: real `<button>`, `<table>`, `<nav>`, `<main>`, headings in order; landmark labels.
- Live regions: alerts/toasts `aria-live="polite"`; sim clock `aria-live="off"` (too noisy) but exposed on demand.
- Charts: `role="img"`, `aria-label`, hidden table; heatmap cells have text alternatives.
- Colorblind: status uses icon + text; heatmap has pattern fallback? No — use labeled legend + values on hover; critical cells get a border.
- Zoom 200%: no clipping; grids reflow.
- Reduced motion honored globally.
- Forms: label always visible, errors inline + `aria-describedby`, no placeholder-only labels.

---

## 12. Implementation notes

- Tailwind v4 `@theme` maps tokens to utilities; no arbitrary hex in components.
- `components/ui` has no data fetching and no sim imports.
- Use CSS container queries for cluster cards and KPI tiles.
- Node tiles use `contain: layout paint style` to keep the 280-node wall cheap.
- Charts render into a measured container via `ResizeObserver`; no fixed pixel widths.
- Icons and fonts self-hosted; no runtime CDN.
- Prefer `border` over `box-shadow`; prefer `gap` over margins.

---

## 13. QA checklist

- [ ] No color outside tokens (search hex in `components/`).
- [ ] Every screen has loading, empty, error, degraded states.
- [ ] All charts have table fallbacks.
- [ ] All statuses have icon + label.
- [ ] Keyboard-only pass on all 13 routes.
- [ ] 390px pass: no clipped text, no horizontal page scroll.
- [ ] Reduced-motion pass.
- [ ] No text below 11px except micro-labels at 10px.
- [ ] No more than one primary button per view.
- [ ] Toast never covers the primary action.


---

## 14. Themes — "Cold Aisle" and "Lights On"

GOODPUT ships two themes. The default is **Cold Aisle** (dark), the 2 a.m. facility. **Lights On** is the same console in a warm paper palette for daylight, meetings, projectors, and people who simply prefer it. Both are first-class; neither is an afterthought.

### 14.1 Behavior

- Toggle lives in the shift bar (sun/moon) and in Settings → Appearance.
- Choice persists in `localStorage` under `goodput.theme` (`dark` | `light`).
- An inline script in the root layout applies the stored theme before paint, so there is no white flash and no hydration mismatch.
- All colors come from CSS variables; charts, LEDs, tables, drawers, toasts, and the palette all switch together.
- No theme-specific layout or content changes.

### 14.2 Light tokens

| Token | Dark | Light |
|---|---|---|
| `--ink` | `#0A0C0D` | `#F2EFE9` |
| `--surface` | `#111517` | `#FBFAF6` |
| `--raised` | `#171C1F` | `#FFFFFF` |
| `--hairline` | `#242C2F` | `#DED8CC` |
| `--text` | `#E9EEEB` | `#1B1F1D` |
| `--text-muted` | `#93A19C` | `#4F5854` |
| `--text-faint` | `#5B6A65` | `#5F6963` |
| `--sodium` | `#FFB547` | `#A95800` |
| `--sodium-ink` | `#1A1206` | `#FFFAF2` |
| `--ok` | `#45D08A` | `#176B42` |
| `--crit` | `#FF5D5D` | `#B3261E` |
| `--info` | `#7FA8FF` | `#2B5AA6` |

Status tints (8–10% fills) are recomputed against the light surface; text uses the darker status color so contrast stays ≥ 4.5:1. LED colors keep their meaning but get a light-mode variant (amber `#E08A00`, green `#2F8F62`, red `#C0392B`, idle `#D8D2C6`).

### 14.3 Rules

- Never hardcode a hex in a component; use a token or a `var(--…)`.
- The heat scale is a variable ramp (`--heat-1…7`), not a hardcoded rainbow.
- The dark theme remains the brand default; light is a preference, not a different product.
- Test both themes on every screen touched. The screenshot set must include at least one light-mode control shot.

### 14.4 Verification

- Playwright: toggle in the shift bar, assert `document.documentElement.dataset.theme === 'light'`, reload, assert persistence.
- Contrast: text ≥ 4.5:1, UI boundaries ≥ 3:1 on both surfaces.
- Charts: series colors resolve through variables; no black labels on dark or white labels on light.

## 15. Operator surfaces added in the audit pass

- **Universal search.** `⌘K` is an entity search, not a navigation menu. Nodes, jobs, incidents, runbooks, and shifts are grouped and deep-linked. Entity matches rank above generic actions.
- **Risk radar.** A 0–100 node score with visible evidence. `watch` is info, `elevated` is amber, `critical` is red. The copy explicitly calls it a heuristic, not a prophecy.
- **Shift brief.** A generated drawer for the handoff artifact: headline, four state numbers, top risks, open incidents, queue head, and three next actions. Copy is Markdown/Slack-ready. Same focus-trap and Escape contract as the other drawers.
- **At-risk filter.** Fleet uses the same risk function as the radar, so “at risk” cannot drift from the panel.
