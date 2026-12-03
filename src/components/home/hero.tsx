import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Coins, Route, ShieldCheck } from "lucide-react";
import { Container } from "@/components/common/container";
import { Button } from "@/components/ui/button";

const CAPABILITIES = [
  { icon: Route, title: "Road-aware routing", body: "Routes follow real roads and reported conditions." },
  { icon: ShieldCheck, title: "Vehicle suitability", body: "Payload, size and road limits checked per vehicle." },
  { icon: Coins, title: "Transparent cost", body: "Every cost line shown, with the rate version used." },
];

export function Hero() {
  return (
    <section className="relative -mt-16 flex min-h-svh flex-col overflow-hidden bg-graphite text-white">
      <Image
        src="/images/hero-hill-road-truck.jpg"
        alt="Tipper truck crossing a stream on a hill road in Nepal"
        fill
        preload
        sizes="100vw"
        className="object-cover object-[68%_center]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(15_20_25/0.94)_0%,rgb(15_20_25/0.78)_34%,rgb(15_20_25/0.25)_62%,rgb(15_20_25/0.05)_100%)]" />
      <div className="absolute inset-0 bg-[rgb(15_20_25/0.45)] lg:hidden" />
      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-[rgb(15_20_25/0.9)] to-transparent" />
      <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[rgb(15_20_25/0.55)] to-transparent" />

      <Container className="relative grid w-full flex-1 items-center gap-10 pb-10 pt-28 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end lg:pb-14">
        <div>
          <h1 className="font-display text-[clamp(3.25rem,6.6vw,6.5rem)] font-bold leading-[0.88] tracking-[-0.01em]">
            <span className="block lg:whitespace-nowrap">Construction supply.</span>
            <span className="block lg:whitespace-nowrap">Smarter logistics.</span>
          </h1>
          <p className="mt-7 max-w-[46ch] text-lg leading-relaxed text-white/75 sm:text-xl">
            Buy cement, steel, aggregates and machinery from verified Nepali suppliers. See which truck
            can actually reach your site, and what it will cost, before you order.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button size="lg" asChild className="h-12 px-6 text-base">
              <Link href="/marketplace">
                Explore marketplace <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-12 border-white/30 bg-white/5 px-6 text-base text-white backdrop-blur-sm hover:bg-white/15 hover:text-white"
            >
              <Link href="/calculate-delivery">Calculate delivery</Link>
            </Button>
          </div>
        </div>

        <RouteTicket />
      </Container>

      <Container className="relative w-full">
        <ul className="grid gap-4 border-t border-white/15 py-6 sm:grid-cols-3 sm:gap-8">
          {CAPABILITIES.map((c) => (
            <li key={c.title} className="flex gap-3">
              <c.icon className="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <p className="font-medium">{c.title}</p>
                <p className="mt-0.5 hidden text-sm text-white/60 sm:block">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** A representative delivery estimate, labelled as a sample (no live figures on the marketing page). */
function RouteTicket() {
  return (
    <div className="hidden rounded-2xl border border-white/15 bg-[rgb(18_24_30/0.62)] p-5 shadow-2xl backdrop-blur-xl md:block md:max-w-sm lg:max-w-none">
      <div className="flex items-center justify-between">
        <span className="text-sm text-white/60">Sample delivery estimate</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#287c61]/25 px-2.5 py-0.5 text-xs font-medium text-[#8fd9b9]">
          <span className="size-1.5 rounded-full bg-current" />
          Feasible
        </span>
      </div>

      <svg viewBox="0 0 320 64" className="mt-4 h-16 w-full" aria-hidden>
        <path
          d="M10 46 C 70 46, 80 14, 140 18 S 230 52, 310 20"
          fill="none"
          stroke="rgb(255 255 255 / 0.18)"
          strokeWidth="3"
          strokeDasharray="2 7"
          strokeLinecap="round"
        />
        <path
          d="M10 46 C 70 46, 80 14, 140 18 S 230 52, 310 20"
          fill="none"
          stroke="#e87532"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          className="route-draw"
        />
        <circle cx="10" cy="46" r="6" fill="#fff" />
        <circle cx="10" cy="46" r="2.5" fill="#202a32" />
        <circle cx="310" cy="20" r="7" fill="#e87532" className="route-stop-end" />
        <circle cx="310" cy="20" r="2.5" fill="#fff" className="route-stop-end" />
      </svg>

      <div className="mt-1 flex justify-between gap-4 text-sm">
        <div>
          <p className="text-white/50">From</p>
          <p className="font-medium">Chobhar quarry</p>
        </div>
        <div className="text-right">
          <p className="text-white/50">To</p>
          <p className="font-medium">Jhamsikhel site</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-sm">
        {[
          ["Distance", "9.4 km"],
          ["Drive time", "24 min"],
          ["Vehicle", "2.5 t truck"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-white/50">{k}</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex items-end justify-between rounded-xl bg-white/[0.06] px-4 py-3">
        <span className="text-sm text-white/60">Delivery cost</span>
        <span className="font-display text-3xl font-bold tabular-nums leading-none">NPR 14,250</span>
      </div>
    </div>
  );
}
