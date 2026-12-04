import Link from "next/link";
import { LogoMark } from "@/components/shell";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center">
      <LogoMark size={28} />
      <div className="mt-6 mono text-[10px] tracking-[0.16em] text-faint">404 · NODE NOT IN FLEET</div>
      <h1 className="h1 mt-3 text-[34px]">This node isn&apos;t in the fleet.</h1>
      <p className="mt-2 max-w-[440px] text-[12px] leading-relaxed text-muted">
        Check the ID, or go back to the console. If it was a real node, it would be in repair by now.
      </p>
      <div className="mt-5 flex gap-2">
        <Link href="/control" className="btn btn-primary">Mission Control</Link>
        <Link href="/fleet" className="btn btn-secondary">Fleet</Link>
      </div>
    </div>
  );
}
