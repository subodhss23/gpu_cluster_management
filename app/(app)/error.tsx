"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[goodput]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <AlertTriangle size={22} className="text-warn" />
      <h1 className="h2 mt-4 text-[24px]">The console hit an unhandled error.</h1>
      <p className="mt-2 max-w-[480px] text-[12px] leading-relaxed text-muted">
        The fleet is still running; this view isn&apos;t. Retry the render, or go back to Mission Control. The error was
        logged without any personal data.
      </p>
      <div className="mt-5 flex gap-2">
        <button className="btn btn-primary" onClick={reset}>Retry</button>
        <Link href="/control" className="btn btn-secondary">Mission Control</Link>
      </div>
      {process.env.NODE_ENV === "development" && (
        <pre className="mt-6 max-w-[640px] overflow-auto rounded border border-hairline bg-surface p-3 text-left font-mono text-[10px] text-faint">{error.message}</pre>
      )}
    </div>
  );
}
