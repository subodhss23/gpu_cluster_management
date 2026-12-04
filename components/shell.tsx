"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  LogOut,
  Bell,
  BookOpen,
  ChevronsLeft,
  ChevronsRight,
  CircleDot,
  Command,
  Gauge,
  GraduationCap,
  LayoutDashboard,
  ListTree,
  Menu,
  Network,
  Pause,
  Play,
  ScrollText,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Siren,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { cn, fmtClock, fmtDuration } from "@/lib/utils";
import { useSim, useSimState, useToast } from "@/components/providers";
import { track } from "@/lib/analytics";
import { Tour } from "@/components/tour";
import { ThemeToggle, useTheme } from "@/components/theme";
import { useFocusTrap } from "@/lib/use-focus-trap";
import type { Identity } from "@/lib/auth/types";

export interface SearchIndex {
  runbooks: { slug: string; title: string; severity: string; free: boolean }[];
  shifts: { id: string; title: string; tier: number; free: boolean }[];
}

export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="3" y="14" width="3.5" height="7" fill="var(--sodium)" />
      <rect x="9" y="9" width="3.5" height="12" fill="var(--sodium)" />
      <rect x="15" y="3" width="3.5" height="18" fill="var(--sodium)" opacity="0.9" />
      <rect x="2" y="11.5" width="18" height="1.2" fill="var(--ink)" />
    </svg>
  );
}

const NAV = [
  {
    section: "Operate",
    items: [
      { href: "/control", label: "Mission Control", icon: LayoutDashboard },
      { href: "/fleet", label: "Fleet", icon: Server },
      { href: "/jobs", label: "Jobs & Queues", icon: ListTree },
      { href: "/capacity", label: "Capacity", icon: Gauge },
      { href: "/incidents", label: "Incidents", icon: Siren },
      { href: "/fabric", label: "Fabric", icon: Network },
      { href: "/power", label: "Power & Cooling", icon: Zap },
      { href: "/telemetry", label: "Telemetry", icon: Activity },
    ],
  },
  {
    section: "Learn",
    items: [
      { href: "/academy", label: "Academy", icon: GraduationCap },
      { href: "/runbooks", label: "Runbooks", icon: BookOpen },
      { href: "/log", label: "Shift Log", icon: ScrollText },
    ],
  },
  {
    section: "Org",
    items: [
      { href: "/teams", label: "Teams & Quotas", icon: Users },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

function Sidebar({
  identity,
  mobileOpen,
  onClose,
  collapsed,
  onToggleCollapse,
}: {
  identity: Identity;
  mobileOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const pathname = usePathname();
  const trapRef = useFocusTrap<HTMLElement>(mobileOpen, onClose);
  return (
    <>
      {mobileOpen && <div className="mobile-scrim" onClick={onClose} aria-hidden />}
      <aside ref={trapRef} tabIndex={-1} className={cn("app-sidebar outline-none", mobileOpen && "open")} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-[-0.03em]">
            GOOD<span className="text-sodium">PUT</span>
          </span>
          <span className="sidebar-label ml-auto mono text-[9px] text-faint">v0.1</span>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto pb-3">
          {NAV.map((group) => (
            <div key={group.section}>
              <div className="sidebar-section">{group.section}</div>
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/control" && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-active={active}
                    aria-current={active ? "page" : undefined}
                    className="sidebar-link"
                    onClick={onClose}
                    title={item.label}
                  >
                    <Icon size={16} strokeWidth={1.6} className="shrink-0" />
                    <span className="sidebar-label truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-hairline p-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-raised text-[10px] font-semibold text-sodium">
              {identity.name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-medium">{identity.name}</div>
              <div className="sidebar-footer-text flex items-center gap-1.5 text-[10px] text-faint">
                <span>{identity.demo ? "Demo operator" : "Compute Ops · L1"}</span>
                <span className="chip chip-sodium h-[15px] px-1 text-[8px]">
                  {identity.plan === "free" ? "FREE" : identity.plan.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <form action="/api/auth/signout" method="post">
              <button className="rounded p-1 text-faint hover:bg-raised hover:text-crit" type="submit" aria-label="Sign out" title="Sign out">
                <LogOut size={13} />
              </button>
            </form>
            <button
              onClick={onToggleCollapse}
              className="hidden rounded p-1 text-faint hover:bg-raised hover:text-body lg:block"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <ChevronsRight size={14} /> : <ChevronsLeft size={14} />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function ShiftBar({ onMenu, searchIndex }: { onMenu: () => void; searchIndex: SearchIndex }) {
  const state = useSimState();
  const { engine } = useSim();
  const pathname = usePathname();
  const unacked = state.alerts.filter((a) => !a.acked).length;
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="app-shiftbar">
        <button
          className="ml-2 rounded p-1.5 text-muted hover:bg-raised hover:text-body lg:hidden"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <div className="hidden items-center gap-2 pl-4 lg:flex">
          <span className="mono text-[10px] tracking-[0.14em] text-faint">MERIDIAN</span>
          <span className="text-faint">/</span>
          <span className="mono text-[10px] tracking-[0.14em] text-muted">COMPUTE OPS</span>
        </div>

        <div className="ml-auto flex items-center gap-2.5">
          <div className="flex items-center gap-2">
            <span className={cn("dot", engine.isPaused() ? "dot-warn" : "dot-ok live-dot")} />
            <span className="mono text-[12px] tabular-nums text-body">{fmtClock(state.clockMs)}</span>
            <span className="shiftbar-clock-label micro">UTC</span>
          </div>

          <div className="hidden items-center rounded border border-hairline bg-surface p-0.5 sm:flex">
            {([1, 4, 12] as const).map((s) => (
              <button
                key={s}
                onClick={() => engine.setSpeed(s)}
                className={cn(
                  "mono rounded-[2px] px-1.5 py-0.5 text-[10px] transition-colors",
                  state.speed === s ? "bg-sodium text-sodium-ink" : "text-faint hover:text-body",
                )}
                aria-pressed={state.speed === s}
              >
                {s}×
              </button>
            ))}
          </div>

          <span className={cn("chip hidden sm:inline-flex", engine.isPaused() ? "chip-warn" : "chip-sodium")}>
            {state.shift ? "SHIFT" : engine.isPaused() ? "PAUSED" : "PROD"}
          </span>

          <button
            onClick={() => setPaletteOpen(true)}
            className="hidden items-center gap-2 rounded border border-hairline bg-surface px-2 py-1 text-faint hover:border-hairline-strong hover:text-body md:flex"
            aria-label="Open command palette"
          >
            <Search size={13} />
            <span className="text-[11px]">Command</span>
            <span className="kbd">⌘K</span>
          </button>

          <button
            onClick={() => engine.setPaused(!engine.isPaused())}
            className="hidden rounded p-1.5 text-muted hover:bg-raised hover:text-body sm:block"
            aria-label={engine.isPaused() ? "Resume simulation" : "Pause simulation"}
            title={engine.isPaused() ? "Resume simulation" : "Pause simulation"}
          >
            {engine.isPaused() ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <ThemeToggle />
          <Link
            href="/incidents"
            className="relative rounded p-1.5 text-muted hover:bg-raised hover:text-body"
            aria-label={`${unacked} unacknowledged alerts`}
          >
            <Bell size={17} />
            {unacked > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-crit px-1 text-[9px] font-bold text-white">
                {unacked > 9 ? "9+" : unacked}
              </span>
            )}
          </Link>

          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-hairline-strong bg-raised text-[10px] font-semibold text-sodium">
            M
          </div>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} pathname={pathname} searchIndex={searchIndex} />
    </>
  );
}

function ShiftStrip() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const run = state.shift;
  const [hintText, setHintText] = useState<string | null>(null);
  const router = useRouter();
  const paused = engine.isPaused();

  if (!run) return null;
  const elapsed = Math.max(0, Math.round((state.clockMs - run.startClockMs) / 60_000));
  const met = run.def.objectives.filter((o) => run.objectives[o.id]).length;
  const total = run.def.objectives.length;
  const done = run.completed;

  const useHint = () => {
    if (run.hintsUsed >= 3) {
      push({ kind: "info", title: "No hints left", body: "You get three. Finish the shift on your own." });
      return;
    }
    const n = engine.useHint();
    setHintText(run.def.hints[n - 1] ?? "Look at the evidence, then act.");
    push({ kind: "info", title: "Hint used · −5 points", body: "The greybeard is watching." });
  };

  return (
    <div className="shift-strip" data-state={done ? "done" : "active"}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn("dot", done ? "dot-ok" : "dot-warn")} />
          <div className="min-w-0">
            <div className="truncate text-[12px] font-semibold">
              {run.def.title}
              <span className="ml-2 chip chip-muted h-[16px] px-1 text-[8px]">TIER {run.def.tier}</span>
            </div>
            <div className="micro mt-0.5 flex items-center gap-2">
              {done ? (
                <>
                  <span>Complete · {run.score}/100</span>
                  <span className={run.passed ? "chip chip-ok h-[15px] px-1 text-[8px]" : "chip chip-crit h-[15px] px-1 text-[8px]"}>
                    {run.passed ? "PASSED" : "RETRY"}
                  </span>
                </>
              ) : (
                <span>{met}/{total} objectives · {elapsed}m elapsed · target {run.def.minutes}m</span>
              )}
            </div>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          {run.def.objectives.map((o) => (
            <span
              key={o.id}
              title={o.label}
              className={cn(
                "inline-flex h-5 w-5 items-center justify-center rounded-full border text-[9px]",
                run.objectives[o.id]
                  ? "border-[rgba(69,208,138,0.4)] bg-[rgba(69,208,138,0.12)] text-ok"
                  : "border-hairline text-faint",
              )}
            >
              {run.objectives[o.id] ? "✓" : "·"}
            </span>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {!done && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={useHint}>
                <Sparkles size={13} /> Hint
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => engine.pauseShift(!paused)}>
                {paused ? <Play size={13} /> : <Pause size={13} />}
                {paused ? "Resume" : "Pause"}
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => engine.endShift()}>
                End shift
              </button>
            </>
          )}
          {done && (
            <>
              <Link href="/log" className="btn btn-primary btn-sm">
                Handoff
              </Link>
              <Link href="/academy" className="btn btn-ghost btn-sm">
                Academy
              </Link>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  engine.abandonShift();
                  router.push("/control");
                }}
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>
      {hintText && !done && (
        <div className="mt-2 border-t border-[rgba(255,181,71,0.2)] pt-2 text-[11px] leading-relaxed text-muted">
          <span className="mr-1 font-semibold text-sodium">Greybeard:</span>
          {hintText}
        </div>
      )}
      {paused && !done && (
        <div className="mt-2 text-[10px] text-warn">Simulation paused. The fleet is holding still; the shift clock is not free.</div>
      )}
    </div>
  );
}

function CommandPalette({
  open,
  onClose,
  pathname,
  searchIndex,
}: {
  open: boolean;
  onClose: () => void;
  pathname: string;
  searchIndex: SearchIndex;
}) {
  const { engine } = useSim();
  const state = useSimState();
  const router = useRouter();
  const { push } = useToast();
  const { theme, toggle: toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const trapRef = useFocusTrap<HTMLDivElement>(open, onClose);

  const navItems = useMemo(
    () =>
      NAV.flatMap((g) =>
        g.items.map((i) => ({
          id: `nav-${i.href}`,
          group: "Go to",
          label: i.label,
          hint: i.href,
          run: () => router.push(i.href),
        })),
      ),
    [router],
  );

  const actions = useMemo(
    () => [
      {
        id: "ack",
        group: "Action",
        label: "Acknowledge newest alert",
        hint: `${state.alerts.filter((a) => !a.acked).length} unacked`,
        run: () => {
          const alert = state.alerts.find((a) => !a.acked);
          if (alert) {
            engine.ackAlert(alert.id);
            push({ kind: "success", title: "Alert acknowledged", body: alert.title });
          } else {
            push({ kind: "info", title: "Nothing to acknowledge", body: "The board is clear." });
          }
        },
      },
      {
        id: "pause",
        group: "Action",
        label: engine.isPaused() ? "Resume simulation" : "Pause simulation",
        hint: "freeze the fleet",
        run: () => engine.setPaused(!engine.isPaused()),
      },
      {
        id: "speed1",
        group: "Action",
        label: "Set speed 1× (1s = 30s)",
        hint: "",
        run: () => engine.setSpeed(1),
      },
      {
        id: "speed4",
        group: "Action",
        label: "Set speed 4×",
        hint: "",
        run: () => engine.setSpeed(4),
      },
      {
        id: "drain",
        group: "Action",
        label: "Drain bullrun-n041",
        hint: "8 GPUs · will requeue its job",
        run: () => {
          engine.drainNode("bullrun-n041");
          push({ kind: "success", title: "bullrun-n041 drained", body: "Jobs requeued. The node is in repair." });
        },
      },
      {
        id: "runbook",
        group: "Action",
        label: "Open XID 79 runbook",
        hint: "GPU fell off the bus",
        run: () => router.push("/runbooks/xid-79"),
      },
      {
        id: "theme",
        group: "Action",
        label: `Switch to ${theme === "dark" ? "light" : "dark"} mode`,
        hint: theme === "dark" ? "lights on" : "lights off",
        run: toggleTheme,
      },
      {
        id: "tour",
        group: "Action",
        label: "Replay the guided tour",
        hint: "five steps",
        run: () => window.dispatchEvent(new Event("goodput:tour")),
      },
    ],
    [engine, push, router, state.alerts, theme, toggleTheme],
  );

  const entities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [] as { id: string; group: string; label: string; hint: string; run: () => void }[];
    const out: { id: string; group: string; label: string; hint: string; run: () => void }[] = [];
    for (const n of state.nodes.filter((n) => n.id.toLowerCase().includes(q) || n.clusterId.toLowerCase().includes(q)).slice(0, 4)) {
      out.push({ id: `node-${n.id}`, group: "Fleet", label: n.id, hint: `${n.clusterId} · ${n.state}`, run: () => router.push(`/fleet?node=${encodeURIComponent(n.id)}`) });
    }
    for (const j of state.jobs.filter((j) => (j.state === "running" || j.state === "pending") && (j.name.toLowerCase().includes(q) || j.id.toLowerCase().includes(q))).slice(0, 4)) {
      out.push({ id: `job-${j.id}`, group: "Jobs", label: j.name, hint: `${j.teamId.toUpperCase()} · ${j.gpus} GPUs`, run: () => router.push(`/jobs?job=${encodeURIComponent(j.id)}`) });
    }
    for (const i of state.incidents.filter((i) => i.id.toLowerCase().includes(q) || i.title.toLowerCase().includes(q)).slice(0, 3)) {
      out.push({ id: `inc-${i.id}`, group: "Incidents", label: i.title, hint: `${i.id} · SEV${i.sev}`, run: () => router.push(`/incidents/${i.id}`) });
    }
    for (const r of searchIndex.runbooks.filter((r) => r.slug.includes(q) || r.title.toLowerCase().includes(q)).slice(0, 3)) {
      out.push({ id: `rb-${r.slug}`, group: "Runbooks", label: r.title, hint: r.free ? "free" : "pro", run: () => router.push(`/runbooks/${r.slug}`) });
    }
    for (const sh of searchIndex.shifts.filter((sh) => sh.id.includes(q) || sh.title.toLowerCase().includes(q)).slice(0, 3)) {
      out.push({ id: `shift-${sh.id}`, group: "Academy", label: sh.title, hint: `tier ${sh.tier} · ${sh.free ? "free" : "pro"}`, run: () => router.push(`/academy/${sh.id}`) });
    }
    return out;
  }, [query, router, searchIndex, state.incidents, state.jobs, state.nodes, state.version]);

  const items = useMemo(() => {
    const all = [...entities, ...actions, ...navItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all
      .map((i) => {
        const label = i.label.toLowerCase();
        const score = label.startsWith(q) ? 0 : label.includes(q) ? 1 : `${i.hint} ${i.group}`.toLowerCase().includes(q) ? 2 : 9;
        return { item: i, score };
      })
      .filter((x) => x.score < 9)
      .sort((a, b) => a.score - b.score)
      .map((x) => x.item);
  }, [actions, entities, navItems, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    setTimeout(() => inputRef.current?.focus(), 30);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((v) => Math.min(items.length - 1, v + 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((v) => Math.max(0, v - 1));
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const item = items[active];
        if (item) {
          item.run();
          track("command_palette_action", { action: item.id, path: pathname });
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, items, onClose, open, pathname]);

  if (!open) return null;

  return (
    <div className="palette-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={trapRef} tabIndex={-1} className="palette outline-none" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="flex items-center gap-2 border-b border-hairline px-3 py-2.5">
          <Command size={15} className="text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Search a node, job, incident, runbook, or shift…"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-faint"
            aria-label="Command search"
          />
          <span className="kbd">ESC</span>
        </div>
        <div className="max-h-[52vh] overflow-y-auto p-2">
          {items.length === 0 && <div className="px-3 py-6 text-center text-[12px] text-faint">No matches. Try a node like &ldquo;n041&rdquo;, a job, or &ldquo;runbook&rdquo;.</div>}
          {items.map((item, i) => (
            <div
              key={item.id}
              data-active={i === active}
              className="palette-item"
              onMouseEnter={() => setActive(i)}
              onClick={() => {
                item.run();
                track("command_palette_action", { action: item.id, path: pathname });
                onClose();
              }}
            >
              <span className="w-12 shrink-0 text-[9px] uppercase tracking-wider text-faint">{item.group}</span>
              <span className="flex-1 truncate">{item.label}</span>
              <span className="truncate text-[10px] text-faint">{item.hint}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 border-t border-hairline px-3 py-2 text-[10px] text-faint">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span className="ml-auto">GOODPUT · command</span>
        </div>
      </div>
    </div>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const items = [
    { href: "/control", label: "Control", icon: LayoutDashboard },
    { href: "/fleet", label: "Fleet", icon: Server },
    { href: "/jobs", label: "Jobs", icon: ListTree },
    { href: "/incidents", label: "Incidents", icon: Siren },
    { href: "/academy", label: "Academy", icon: GraduationCap },
  ];
  return (
    <nav className="mobile-bottom" aria-label="Mobile navigation">
      {items.map((i) => {
        const active = pathname === i.href || pathname.startsWith(`${i.href}/`);
        const Icon = i.icon;
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cn("flex flex-1 flex-col items-center justify-center gap-1 text-[9px]", active ? "text-sodium" : "text-faint")}
          >
            <Icon size={18} strokeWidth={1.6} />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ identity, searchIndex, children }: { identity: Identity; searchIndex: SearchIndex; children: React.ReactNode }) {
  const state = useSimState();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("goodput.sidebar.collapsed") === "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    track("tab_view", { path: pathname });
  }, [pathname]);

  useEffect(() => {
    let chord: { key: string; at: number } | null = null;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const map: Record<string, string> = { c: "/control", f: "/fleet", j: "/jobs", a: "/academy", i: "/incidents", r: "/runbooks" };
      if (e.key.toLowerCase() === "g") {
        chord = { key: "g", at: Date.now() };
        return;
      }
      if (chord && Date.now() - chord.at < 900 && map[e.key.toLowerCase()]) {
        e.preventDefault();
        router.push(map[e.key.toLowerCase()]);
        chord = null;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const toggleCollapse = () => {
    setCollapsed((v) => {
      const next = !v;
      try {
        window.localStorage.setItem("goodput.sidebar.collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className={cn("app-shell", collapsed && "sidebar-collapsed")}>
      <a
        href="#main"
        className="sr-only rounded bg-sodium px-3 py-2 text-[12px] font-semibold text-sodium-ink focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[120]"
      >
        Skip to content
      </a>
      <ShiftBar onMenu={() => setMobileOpen(true)} searchIndex={searchIndex} />
      <Sidebar
        identity={identity}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />
      <main className="app-main" id="main">
        <div className="app-main-inner">
          <ShiftStrip />
          {state.events[0]?.type === "sim.error" && (
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded border border-[rgba(255,93,93,0.35)] bg-[rgba(255,93,93,0.06)] px-4 py-2.5 text-[11px] text-crit">
              <span className="chip chip-crit">SIM FAULT</span>
              The last simulation tick failed. The previous state is intact; reload to reseed.
              <button className="btn btn-secondary btn-sm ml-auto" onClick={() => window.location.reload()}>Reload</button>
            </div>
          )}
          {children}
        </div>
      </main>
      <MobileNav />
      <Tour />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  meta,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h1 className="page-title">{title}</h1>
          {meta}
        </div>
        {description && <p className="page-desc">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PlanBadge({ plan }: { plan: Identity["plan"] }) {
  if (plan === "free") return <span className="chip chip-muted">FREE</span>;
  return (
    <span className="chip chip-sodium">
      <ShieldCheck size={10} /> {plan.toUpperCase()}
    </span>
  );
}

export function ObjectiveRow({ label, done }: { label: string; done: boolean }) {
  return (
    <div className="flex items-center gap-2 text-[12px]">
      <CircleDot size={12} className={done ? "text-ok" : "text-faint"} />
      <span className={done ? "text-muted line-through" : "text-body"}>{label}</span>
    </div>
  );
}

export function EmptyHint({ children }: { children: React.ReactNode }) {
  return <div className="px-2 py-6 text-center text-[11px] text-faint">{children}</div>;
}

export function SimDuration({ minutes }: { minutes: number }) {
  return <span className="mono">{fmtDuration(minutes)}</span>;
}
