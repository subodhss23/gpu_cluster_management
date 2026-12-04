"use client";

type Props = Record<string, string | number | boolean | undefined>;

let client: { capture: (event: string, props?: Props) => void } | null = null;
let initialized = false;

export function initAnalytics(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;
  void import("posthog-js").then(({ default: posthog }) => {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
      capture_pageview: true,
      person_profiles: "identified_only",
      autocapture: false,
    });
    client = posthog;
  });
}

export function track(event: string, props?: Props): void {
  if (typeof window === "undefined") return;
  if (client) {
    client.capture(event, props);
    return;
  }
  if (process.env.NODE_ENV === "development") {
    const seen = (window as unknown as { __goodputTracked?: Set<string> }).__goodputTracked ?? new Set<string>();
    (window as unknown as { __goodputTracked?: Set<string> }).__goodputTracked = seen;
    if (!seen.has(event)) {
      seen.add(event);
      console.debug("[analytics]", event, props ?? {});
    }
  }
}
