import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  CircleHelp,
  ClipboardList,
  HardHat,
  Route,
  ShieldCheck,
  Store,
  TriangleAlert,
  Truck,
  UserRound,
} from "lucide-react";
import { Container } from "@/components/common/container";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "About" };

const REASONS = [
  {
    title: "Delivery is priced after the sale",
    body: "Buyers agree a material price, then find out what it costs to move. The total is only known once the truck is booked.",
  },
  {
    title: "Roads change with the season",
    body: "A lane that takes a ten-wheeler in spring can be washed out by July. Last month's route is not proof of this month's.",
  },
  {
    title: "The wrong truck costs a day",
    body: "Send a vehicle that can't climb the hill or fit the lane and the load waits, the crew waits, and the pour slips.",
  },
];

const PRINCIPLES = [
  { title: "Unknown is never a pass", body: "A missing bridge limit or vehicle height is shown as unknown and sent for review." },
  { title: "Every report shows its age", body: "Road reports carry when they were made and who made them. Stale ones are marked." },
  { title: "Quotes keep their rates", body: "A quotation stays on the fuel and labour rates it was priced with, even after rates change." },
];

const CHECKS = [
  { icon: CheckCircle2, tone: "text-success", label: "Payload", status: "Passed", note: "4,500 kg cargo on a 5,000 kg truck." },
  { icon: CircleHelp, tone: "text-white/60", label: "Bridge limit", status: "Unknown", note: "No verified axle limit on this route." },
  { icon: TriangleAlert, tone: "text-warning", label: "Road condition", status: "Warning", note: "Unverified landslide report, 1 day old." },
];

const ROLES = [
  { icon: HardHat, title: "Buyers", body: "Homeowners and contractors comparing materials with delivery included." },
  { icon: Store, title: "Suppliers", body: "Depots and dealers listing stock from the warehouse it ships from." },
  { icon: Truck, title: "Transport providers", body: "Fleet owners publishing vehicles, specs and availability." },
  { icon: ClipboardList, title: "Dispatchers", body: "Planners matching orders to vehicles and routes that fit." },
  { icon: UserRound, title: "Drivers", body: "Crews following jobs, reporting road issues and proof of delivery." },
  { icon: ShieldCheck, title: "Administrators", body: "Keeping rates, road data and accounts accurate and current." },
];

export default function AboutPage() {
  return (
    <>
      <Container className="pb-12 pt-12 sm:pt-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <h1 className="font-display text-5xl font-bold leading-[0.92] sm:text-7xl lg:col-span-7">
            Built for the road between the depot and the site
          </h1>
          <p className="max-w-[56ch] text-lg text-muted-foreground lg:col-span-5">
            BuildHaul connects construction buyers, suppliers, transport providers, dispatchers and
            drivers across Nepal, so buying and moving materials is priced, planned and tracked in one
            place.
          </p>
        </div>
        <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-3xl sm:aspect-[21/8]">
          <Image
            src="/images/cranes.jpg"
            alt="Tower cranes over a construction site at dusk"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
      </Container>

      <section className="section bg-card">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-4xl font-bold leading-none sm:text-5xl">Why it exists</h2>
            <p className="mt-4 max-w-[40ch] text-muted-foreground">
              Most of the cost and delay on a small build sits in transport, and almost none of it is
              visible when you order.
            </p>
          </div>
          <ul className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            {REASONS.map((r) => (
              <li key={r.title} className="border-t-2 border-graphite pt-5">
                <h3 className="text-lg font-semibold leading-snug">{r.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="section bg-graphite text-white">
        <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="font-display text-4xl font-bold leading-[0.95] sm:text-6xl">
              Honest about what it doesn&rsquo;t know
            </h2>
            <p className="mt-5 max-w-[52ch] text-lg text-white/70">
              Road data in Nepal is incomplete. Rather than guess, the platform says what it has
              checked, what it hasn&rsquo;t, and how old the information is.
            </p>
            <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {PRINCIPLES.map((p) => (
                <li key={p.title} className="py-4">
                  <h3 className="font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm text-white/65">{p.body}</p>
                </li>
              ))}
            </ul>
          </div>

          <figure>
            <div className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10 sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <span className="flex items-center gap-2 font-semibold">
                  <Route className="size-4 text-primary" /> Light truck, Chobhar to Jhamsikhel
                </span>
                <span className="rounded-full bg-warning/20 px-2.5 py-1 text-xs font-medium text-warning">Manual review</span>
              </div>
              <ul className="mt-4 grid gap-2.5">
                {CHECKS.map((c) => (
                  <li key={c.label} className="flex gap-3 rounded-xl bg-white/[0.05] p-3.5">
                    <c.icon className={`mt-0.5 size-4 shrink-0 ${c.tone}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-medium">{c.label}</span>
                        <span className={`text-xs font-semibold ${c.tone}`}>{c.status}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-white/60">{c.note}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <figcaption className="mt-3 text-sm text-white/55">
              How a route check reads in the app. One unknown is enough to send it for review.
            </figcaption>
          </figure>
        </Container>
      </section>

      <section className="section">
        <Container>
          <h2 className="font-display text-4xl font-bold leading-none sm:text-5xl">Who it&rsquo;s for</h2>
          <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {ROLES.map((r) => (
              <li key={r.title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <r.icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-semibold">{r.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-16 flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <p className="text-lg font-semibold">See it on your own site</p>
              <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
                This is a development preview on sample data for the Kathmandu valley. It doesn&rsquo;t
                show live vehicle positions.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="outline" size="lg" asChild><Link href="/marketplace">Browse marketplace</Link></Button>
              <Button size="lg" asChild><Link href="/calculate-delivery">Calculate delivery</Link></Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
