import Link from "next/link";
import { ArrowRight, Calculator, Gauge, Route, ShieldCheck } from "lucide-react";
import { Container } from "@/components/common/container";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/common/misc";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-graphite text-graphite-foreground">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 22px)",
        }}
      />
      <Container className="relative grid gap-12 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-28">
        <div>
          <Eyebrow className="text-primary">Nepal construction platform</Eyebrow>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Construction supply.
            <br />
            <span className="text-primary">Smarter logistics.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-graphite-foreground/70 sm:text-lg">
            Find construction materials, machinery and reliable delivery solutions through one
            connected platform — compare suppliers, check vehicle suitability and see transparent
            delivery costs before you order.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/marketplace">
                Explore marketplace <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="border-graphite-foreground/25 bg-transparent text-graphite-foreground hover:bg-graphite-foreground/10 hover:text-graphite-foreground">
              <Link href="/calculate-delivery">
                <Calculator className="size-4" /> Calculate delivery
              </Link>
            </Button>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-graphite-foreground/60">
            <li className="inline-flex items-center gap-2"><Route className="size-4 text-primary" /> Road-aware routing</li>
            <li className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /> Vehicle suitability</li>
            <li className="inline-flex items-center gap-2"><Gauge className="size-4 text-primary" /> Transparent cost</li>
          </ul>
        </div>

        {/* Logistics-intelligence snapshot — a representative panel, labelled as a sample. */}
        <div className="rounded-xl border border-sidebar-border bg-steel/40 p-5 shadow-lg backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-graphite-foreground/60">
              Delivery estimate
            </span>
            <span className="rounded bg-success/20 px-2 py-0.5 text-xs font-medium text-success">
              Feasible
            </span>
          </div>
          <div className="mt-4 space-y-3 font-mono text-sm">
            {[
              ["Route", "Chobhar → Jhamsikhel"],
              ["Distance", "9.4 km"],
              ["Est. time", "24 min"],
              ["Vehicle", "Mini truck · 2.5 t"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-sidebar-border/60 pb-2">
                <span className="text-graphite-foreground/55">{k}</span>
                <span>{v}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-1">
              <span className="text-graphite-foreground/55">Delivery cost</span>
              <span className="text-lg font-semibold text-primary">NPR 14,250</span>
            </div>
          </div>
          <p className="mt-4 text-[11px] text-graphite-foreground/40">
            Representative sample. Live figures are calculated per route and vehicle.
          </p>
        </div>
      </Container>
    </section>
  );
}
