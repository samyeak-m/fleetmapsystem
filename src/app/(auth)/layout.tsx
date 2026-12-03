import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { Route, ShieldCheck, Coins } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-graphite p-10 text-graphite-foreground lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 22px)" }}
        />
        <Logo tone="light" href="/" className="relative" />
        <div className="relative">
          <h2 className="font-display text-3xl font-bold leading-tight">
            Construction supply.
            <br />
            <span className="text-primary">Smarter logistics.</span>
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-graphite-foreground/70">
            <li className="flex items-center gap-3"><Route className="size-5 text-primary" /> Road-aware routing across the valley</li>
            <li className="flex items-center gap-3"><ShieldCheck className="size-5 text-primary" /> Vehicle suitability you can trust</li>
            <li className="flex items-center gap-3"><Coins className="size-5 text-primary" /> Transparent, versioned delivery cost</li>
          </ul>
        </div>
        <p className="relative text-xs text-graphite-foreground/40">Development preview · sample data</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo href="/" />
          </div>
          {children}
          <p className="mt-6 text-center text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">← Back to site</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
