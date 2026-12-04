import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      className={cn(
        "btn",
        `btn-${variant}`,
        size === "sm" && "btn-sm",
        size === "lg" && "btn-lg",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "secondary",
  size = "md",
  className,
  children,
  href,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <Link
      href={href}
      className={cn(
        "btn",
        `btn-${variant}`,
        size === "sm" && "btn-sm",
        size === "lg" && "btn-lg",
        className,
      )}
      {...props}
    >
      {children}
    </Link>
  );
}

export function Card({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div className={cn("card", className)} {...props}>
      {children}
    </div>
  );
}

export function Panel({
  title,
  meta,
  actions,
  children,
  className,
  bodyClassName,
  noBody,
  titleWrap,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  noBody?: boolean;
  titleWrap?: boolean;
}) {
  return (
    <section className={cn("panel", className)}>
      {(title || actions) && (
        <header className="panel-h">
          <div className="min-w-0">
            {title && <div className={cn("text-[13px] font-semibold tracking-tight", titleWrap ? "break-words" : "truncate")}>{title}</div>}
            {meta && <div className="micro mt-0.5 truncate">{meta}</div>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(noBody ? "" : "panel-b", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Chip({
  children,
  tone = "muted",
  className,
}: {
  children: ReactNode;
  tone?: "ok" | "warn" | "crit" | "info" | "violet" | "sodium" | "muted";
  className?: string;
}) {
  return <span className={cn("chip", `chip-${tone}`, className)}>{children}</span>;
}

export function Dot({ tone = "ok", pulse = false }: { tone?: string; pulse?: boolean }) {
  return <span className={cn("dot", `dot-${tone}`, pulse && "live-dot")} aria-hidden />;
}

export function Stat({
  label,
  value,
  unit,
  delta,
  hint,
  tone,
  children,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  delta?: ReactNode;
  hint?: string;
  tone?: "ok" | "warn" | "crit" | "sodium" | "cool";
  children?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="stat-label truncate">{label}</span>
        {children}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={cn("stat-value", tone)}>{value}</span>
        {unit && <span className="text-[11px] text-faint">{unit}</span>}
      </div>
      <div className="mt-1 flex items-center gap-2">
        {delta && <span className="text-[11px] text-muted">{delta}</span>}
        {hint && <span className="text-[10px] text-faint">{hint}</span>}
      </div>
    </div>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn("skeleton", className)} style={style} aria-hidden />;
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      {icon && <div className="mb-1 text-faint">{icon}</div>}
      <div className="text-[13px] font-medium">{title}</div>
      {body && <p className="max-w-sm text-[12px] leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "sodium",
  className,
}: {
  value: number;
  tone?: "sodium" | "ok" | "crit" | "info";
  className?: string;
}) {
  const color =
    tone === "ok" ? "var(--ok)" : tone === "crit" ? "var(--crit)" : tone === "info" ? "var(--info)" : "var(--sodium)";
  return (
    <div className={cn("h-1 w-full overflow-hidden rounded-full bg-hairline", className)}>
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }}
      />
    </div>
  );
}

export function KeyHint({ children }: { children: ReactNode }) {
  return <span className="kbd">{children}</span>;
}

export function LiveBadge({ label = "LIVE" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] text-ok">
      <span className="dot dot-ok live-dot" />
      {label}
    </span>
  );
}
