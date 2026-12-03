import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Coins, Route, ShieldCheck } from "lucide-react";
import { Container } from "@/components/common/container";
import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";

export function LogisticsIntelligence() {
  const features = [
    {
      icon: Route,
      title: "Road-aware routing",
      body: "Routes account for road class, surface and reported conditions across the valley, not straight-line distance.",
    },
    {
      icon: ShieldCheck,
      title: "Vehicle suitability",
      body: "Each vehicle is checked against payload, size and road limits. Anything we can't verify is flagged for review, never assumed safe.",
    },
    {
      icon: Coins,
      title: "Transparent cost",
      body: "Fuel, labour, tolls, overhead and margin are listed line by line, with the rate versions used, before you commit.",
    },
  ];
  return (
    <section className="section bg-graphite text-white">
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl sm:aspect-[4/3] lg:aspect-[4/5]">
          <Image
            src="/images/nepal-truck.jpg"
            alt="A painted Nepali goods truck on a roadside in Nepal"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <h2 className="font-display text-4xl font-bold leading-[0.95] sm:text-6xl">
            Delivery you can measure, not guess
          </h2>
          <p className="mt-5 max-w-[52ch] text-lg text-white/70">
            Hill roads, narrow lanes and monsoon washouts decide which truck gets through. The platform
            compares options using real geography, vehicle specs and current road reports.
          </p>
          <ul className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {features.map((f) => (
              <li key={f.title} className="flex gap-5 py-6">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <f.icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-display text-2xl font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-white/65">{f.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    { title: "Find and compare", body: "Search materials and machinery, and compare suppliers and prices." },
    { title: "Set your site", body: "Drop a pin on the map and see the warehouse your order ships from." },
    { title: "Pick a vehicle", body: "Compare vehicles, routes and suitability, each with a full cost breakdown." },
    { title: "Order and track", body: "Request a quotation, confirm the order and follow the delivery." },
  ];
  return (
    <section className="section bg-card">
      <Container>
        <SectionHeading
          title="From search to site in four stops"
          body="One flow, from finding the material to seeing it arrive at your site."
        />
        <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <span
            aria-hidden
            className="absolute left-4 right-0 top-4 hidden border-t-2 border-dashed border-primary/40 lg:block"
          />
          {steps.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="relative flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground ring-8 ring-card">
                {i + 1}
              </span>
              <h3 className="mt-5 font-display text-2xl font-bold">{s.title}</h3>
              <p className="mt-2 max-w-[32ch] text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
        <SignUpPanels />
      </Container>
    </section>
  );
}

function PhotoPanel({
  image,
  alt,
  title,
  body,
  children,
}: {
  image: string;
  alt: string;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-3xl p-8 text-white sm:p-10">
      <Image src={image} alt={alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="-z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-[rgb(15_20_25/0.92)] via-[rgb(15_20_25/0.55)] to-[rgb(15_20_25/0.1)]" />
      <h3 className="font-display text-4xl font-bold leading-none">{title}</h3>
      <p className="mt-3 max-w-[42ch] text-white/75">{body}</p>
      <div className="mt-7 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

function SignUpPanels() {
  return (
    <div className="mt-16 grid gap-4 md:grid-cols-2">
        <PhotoPanel
          image="/images/kathmandu-site.jpg"
          alt="A multi-storey building under construction in Kathmandu"
          title="Building something?"
          body="Compare suppliers and get a delivery estimate for your exact site. Buyer accounts are free."
        >
          <Button size="lg" asChild>
            <Link href="/register?as=buyer">
              Create buyer account <ArrowRight className="size-4" />
            </Link>
          </Button>
        </PhotoPanel>
        <PhotoPanel
          image="/images/loading-bricks.jpg"
          alt="A forklift loading pallets of bricks onto a truck"
          title="Supplying or hauling?"
          body="List products and warehouses, or add your fleet and pick up delivery work across the valley."
        >
          <Button size="lg" variant="secondary" asChild>
            <Link href="/register?as=supplier">Join as supplier</Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            asChild
            className="border-white/35 bg-white/5 text-white hover:bg-white/15 hover:text-white"
          >
            <Link href="/register?as=transport">Join as transporter</Link>
          </Button>
        </PhotoPanel>
    </div>
  );
}
