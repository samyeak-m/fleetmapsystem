import Link from "next/link";
import { Logo } from "./logo";

const YEAR = new Date().getFullYear();

const COLUMNS = [
  {
    title: "Marketplace",
    links: [
      { href: "/marketplace?kind=material", label: "Materials" },
      { href: "/marketplace?kind=machinery", label: "Machinery" },
      { href: "/suppliers", label: "Suppliers" },
      { href: "/calculate-delivery", label: "Calculate delivery" },
    ],
  },
  {
    title: "Platform",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/register?as=supplier", label: "Sell on BuildHaul" },
      { href: "/register?as=transport", label: "Join as transporter" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create account" },
      { href: "/buyer", label: "Buyer dashboard" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-graphite text-graphite-foreground">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo tone="light" />
          <p className="mt-4 text-sm text-graphite-foreground/65">
            One connected platform for construction materials, machinery and measurable delivery
            across Nepal.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="font-display text-sm font-semibold">{col.title}</h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href + l.label}>
                  <Link
                    href={l.href}
                    className="text-sm text-graphite-foreground/65 transition-colors hover:text-graphite-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-sidebar-border">
        <div className="container-x flex flex-col items-start justify-between gap-2 py-5 text-xs text-graphite-foreground/55 sm:flex-row sm:items-center">
          <p>© {YEAR} BuildHaul — development preview. Not production data.</p>
          <p>Kathmandu, Nepal · Prices in NPR · Metric units</p>
        </div>
      </div>
    </footer>
  );
}
