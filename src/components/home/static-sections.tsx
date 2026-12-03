import Link from "next/link";
import { Container } from "@/components/common/container";
import { Eyebrow } from "@/components/common/misc";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  MapPinned,
  PackageCheck,
  Route,
  ShieldCheck,
  Truck,
  Coins,
  ArrowRight,
} from "lucide-react";

export function LogisticsIntelligence() {
  const features = [
    { icon: Route, title: "Road-aware routing", body: "Routes consider road classification, surface and reported conditions across the valley — not just straight-line distance." },
    { icon: ShieldCheck, title: "Vehicle suitability", body: "Every option is checked for payload, dimensions and road limits. Unknown values are flagged for review, never assumed safe." },
    { icon: Coins, title: "Transparent cost", body: "See each component — fuel, labour, tolls, overhead and margin — with the rate versions used, before you commit." },
  ];
  return (
    <section className="section">
      <Container>
        <div className="max-w-2xl">
          <Eyebrow>Logistics intelligence</Eyebrow>
          <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
            Delivery you can measure, not guess
          </h2>
          <p className="mt-3 text-muted-foreground">
            The platform compares delivery options using real geography, vehicle specifications and
            changing road conditions — so you choose with evidence.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-lg border border-border bg-card p-6 shadow-xs">
              <span className="flex size-11 items-center justify-center rounded-md bg-primary/10 text-primary">
                <f.icon className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    { icon: ClipboardList, title: "Find & compare", body: "Search materials and machinery, compare suppliers and prices." },
    { icon: MapPinned, title: "Set destination", body: "Pick your site on the map and view the real pickup warehouse." },
    { icon: Truck, title: "Calculate delivery", body: "Compare vehicles, routes and suitability with a transparent cost." },
    { icon: PackageCheck, title: "Order & track", body: "Request a quotation, confirm the order and track the delivery." },
  ];
  return (
    <section className="section bg-graphite text-graphite-foreground">
      <Container>
        <Eyebrow className="text-primary">How it works</Eyebrow>
        <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">From search to site</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="relative">
              <span className="font-mono text-sm text-primary/70">0{i + 1}</span>
              <span className="mt-3 flex size-11 items-center justify-center rounded-md bg-steel text-primary">
                <s.icon className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-graphite-foreground/65">{s.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function RegistrationCtas() {
  return (
    <section className="section">
      <Container className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col rounded-xl border border-border bg-card p-8 shadow-xs">
          <h3 className="font-display text-xl font-bold">Buy with confidence</h3>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">
            Compare suppliers and get measurable delivery estimates for your site. Free to create a
            buyer account.
          </p>
          <Button className="mt-6 w-fit" asChild>
            <Link href="/register?as=buyer">Create buyer account <ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        <div className="flex flex-col rounded-xl border border-primary/30 bg-primary/5 p-8 shadow-xs">
          <h3 className="font-display text-xl font-bold">Sell or move materials</h3>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">
            List products, manage inventory and warehouses, or offer transport and earn delivery
            work across the valley.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/register?as=supplier">Join as supplier</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/register?as=transport">Join as transporter</Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
