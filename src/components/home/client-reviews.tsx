"use client";
import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Package, Quote, Star } from "lucide-react";
import { Container } from "@/components/common/container";
import { SectionHeading } from "@/components/common/section-heading";
import { cn } from "@/lib/utils";

// Placeholder copy until real buyer reviews are collected. Photos are unidentifiable on purpose.
const REVIEWS = [
  {
    quote:
      "The estimate showed a 2.5 tonne truck was the biggest that could get up our lane. The supplier had planned to send a ten-wheeler, so that saved us a wasted trip.",
    name: "Suman Karki",
    role: "Homeowner, Budhanilkantha",
    photo: "homeowner",
    ordered: "Machine-made brick",
    rating: 5,
  },
  {
    quote:
      "We compare cement rates from three depots on one screen, and delivery is already on the quote. No more calling around before every pour.",
    name: "Bikash Thapa",
    role: "Purchase lead, Lalitpur",
    photo: "purchase-lead",
    ordered: "OPC 53-grade cement",
    rating: 5,
  },
  {
    quote:
      "Hired an excavator for a week. Rental, transport and operator were itemised, so there was nothing to argue about on the invoice.",
    name: "Rojan Shakya",
    role: "Site engineer, Bhaktapur",
    photo: "site-engineer",
    ordered: "20-tonne hydraulic excavator",
    rating: 4,
  },
  {
    quote:
      "Monsoon closed the usual road to our site. The route was flagged before dispatch and the driver came in from the ring road side instead.",
    name: "Nabin Tamang",
    role: "Contractor, Kirtipur",
    photo: "contractor",
    ordered: "River sand (fine)",
    rating: 5,
  },
  {
    quote:
      "I order rebar for three small jobs at once. Each delivery has its own estimate, so I know what to charge each client for transport.",
    name: "Dipesh Rai",
    role: "Mason team lead, Kathmandu",
    photo: "mason",
    ordered: "TMT rebar 16 mm",
    rating: 4,
  },
  {
    quote:
      "The quotation kept the rate version it was priced on. When fuel went up the next week, our agreed price stayed the same.",
    name: "Pratima Gurung",
    role: "Project manager, Lalitpur",
    photo: "project-manager",
    ordered: "Crushed stone 20 mm",
    rating: 5,
  },
  {
    quote:
      "Booking a crane used to take a day of phone calls. Here I could see which one could actually reach the plot before I asked for a quote.",
    name: "Anup Joshi",
    role: "Architect, Patan",
    photo: "architect",
    ordered: "25-tonne mobile crane",
    rating: 5,
  },
  {
    quote:
      "We restock cement every fortnight. Seeing stock at each warehouse means I order from the one closest to the shop, not just the cheapest.",
    name: "Sarita Shrestha",
    role: "Hardware store owner, Thimi",
    photo: "store-owner",
    ordered: "PPC cement",
    rating: 4,
  },
];

const INTERVAL_MS = 1000;
const ARROW =
  "group/btn flex size-10 items-center justify-center rounded-full bg-muted text-foreground transition-[background-color,color,box-shadow] duration-200 hover:bg-primary hover:text-primary-foreground hover:shadow-[0_6px_16px_-6px_rgb(232_117_50/0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";
const LOOP = [...REVIEWS, ...REVIEWS];

const cardStep = (el: HTMLElement) =>
  (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
const setWidth = (el: HTMLElement) =>
  (el.children[REVIEWS.length] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;

// The list is rendered twice; jumping by one set width is invisible, so the loop never rewinds.
function advance(el: HTMLElement, dir: 1 | -1) {
  const set = setWidth(el);
  const step = cardStep(el);
  if (dir === 1 && el.scrollLeft >= set - 1) el.scrollLeft -= set;
  if (dir === -1 && el.scrollLeft < step - 1) el.scrollLeft += set;
  el.scrollBy({ left: dir * step, behavior: "smooth" });
}

export function ClientReviews() {
  const track = React.useRef<HTMLDivElement>(null);
  const thumbA = React.useRef<HTMLSpanElement>(null);
  const thumbB = React.useRef<HTMLSpanElement>(null);
  const counter = React.useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [touched, setTouched] = React.useState(false);

  const paint = React.useCallback(() => {
    const el = track.current;
    if (!el || !thumbA.current || !thumbB.current) return;
    const set = setWidth(el);
    const p = (el.scrollLeft % set) / set;
    const w = `${Math.min(1, el.clientWidth / set) * 100}%`;
    thumbA.current.style.width = thumbB.current.style.width = w;
    thumbA.current.style.left = `${p * 100}%`;
    thumbB.current.style.left = `${(p - 1) * 100}%`;
    if (counter.current) {
      counter.current.textContent = `${(Math.round(el.scrollLeft / cardStep(el)) % REVIEWS.length) + 1} / ${REVIEWS.length}`;
    }
  }, []);

  React.useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [paint]);

  React.useEffect(() => {
    const el = track.current;
    if (!el || hovered || focused || touched || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => advance(el, 1), INTERVAL_MS);
    return () => clearInterval(id);
  }, [hovered, focused, touched]);

  const go = (dir: 1 | -1) => {
    if (track.current) advance(track.current, dir);
  };

  return (
    <section className="section overflow-hidden">
      <Container>
        <SectionHeading
          title="What buyers say"
          body="Homeowners, contractors and site engineers on ordering and delivery through BuildHaul."
        />
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Buyer reviews"
          onPointerDown={(e) => e.pointerType !== "mouse" && setTouched(true)}
          onFocus={(e) => e.target.matches(":focus-visible") && setFocused(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
        >
          <div
            ref={track}
            onScroll={paint}
            className="-mx-4 -mb-10 mt-7 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-10 pt-2 [scrollbar-width:none]"
          >
            {LOOP.map((r, i) => {
              const clone = i >= REVIEWS.length;
              return (
                <figure
                  key={`${r.name}-${i}`}
                  aria-hidden={clone || undefined}
                  inert={clone}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
                  aria-label={clone ? undefined : `Review ${i + 1} of ${REVIEWS.length}`}
                  className="group relative flex w-[85%] shrink-0 cursor-pointer snap-start flex-col overflow-hidden rounded-2xl bg-card p-6 ring-1 ring-border transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-[calc((100%-1.25rem)/2)] sm:p-7 lg:w-[calc((100%-2.5rem)/3)]"
                >
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 motion-reduce:transition-none"
                  />
                  <figcaption className="flex items-center gap-3.5">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-transparent ring-offset-2 ring-offset-card transition-[box-shadow] duration-300 group-hover:ring-primary">
                      <Image src={`/images/reviews/${r.photo}.jpg`} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold transition-colors duration-300 group-hover:text-primary">{r.name}</span>
                      <span className="block text-sm text-muted-foreground">{r.role}</span>
                    </span>
                    <Quote aria-hidden className="size-7 shrink-0 fill-primary/15 text-primary/15 transition-[color,fill,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-12 group-hover:scale-110 group-hover:fill-primary group-hover:text-primary" />
                  </figcaption>
                  <span className="mt-5 flex gap-0.5 text-warning" role="img" aria-label={`Rated ${r.rating} out of 5`}>
                    {Array.from({ length: 5 }, (_, s) => (
                      <Star key={s} className={cn("size-4", s < r.rating ? "fill-current" : "opacity-30")} />
                    ))}
                  </span>
                  <blockquote className="mb-6 mt-3 leading-relaxed text-foreground/85">&ldquo;{r.quote}&rdquo;</blockquote>
                  <p className="mt-auto flex items-center gap-2 border-t border-border/70 pt-4 text-sm text-muted-foreground transition-colors duration-300 group-hover:text-foreground">
                    <Package className="size-4 shrink-0 text-primary" />
                    Ordered {r.ordered}
                  </p>
                </figure>
              );
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <div
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
              className="group/pill inline-flex cursor-pointer items-center rounded-full bg-card p-1.5 shadow-float ring-1 ring-border/70 transition-shadow duration-300 hover:shadow-float-hover"
            >
              <button type="button" onClick={() => go(-1)} aria-label="Previous review" className={ARROW}>
                <ChevronLeft className="size-5 transition-transform duration-200 group-hover/btn:-translate-x-0.5" />
              </button>
              <span aria-hidden className="flex items-center gap-3 px-4">
                <span ref={counter} className="w-9 text-center text-sm font-semibold tabular-nums">
                  1 / {REVIEWS.length}
                </span>
                <span className="relative h-1 w-24 overflow-hidden rounded-full bg-border transition-[width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/pill:h-1.5 group-hover/pill:w-32">
                  <span ref={thumbA} className="absolute inset-y-0 rounded-full bg-primary" />
                  <span ref={thumbB} className="absolute inset-y-0 rounded-full bg-primary" />
                </span>
              </span>
              <button type="button" onClick={() => go(1)} aria-label="Next review" className={ARROW}>
                <ChevronRight className="size-5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
