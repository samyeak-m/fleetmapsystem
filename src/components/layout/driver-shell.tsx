"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera,
  ClipboardList,
  History,
  LogOut,
  Navigation,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/context";
import {
  DriverLocationProvider,
  LocationDot,
} from "@/features/driver/location";

const TABS = [
  { href: "/driver", label: "Jobs", icon: ClipboardList },
  { href: "/driver/navigation", label: "Navigate", icon: Navigation },
  { href: "/driver/proof", label: "Proof", icon: Camera },
  { href: "/driver/history", label: "History", icon: History },
  { href: "/driver/issues", label: "Issue", icon: Wrench },
];

export function DriverShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();

  return (
    <DriverLocationProvider>
      <div className="mx-auto flex min-h-dvh max-w-md flex-col border-x border-border bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-graphite px-4 text-graphite-foreground">
          <div>
            <p className="text-sm font-semibold">{user?.name ?? "Driver"}</p>
            <p className="text-[11px] text-graphite-foreground/70">
              On duty, <LocationDot />
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-graphite-foreground hover:bg-white/10"
              onClick={() => {
                signOut();
                router.push("/login");
              }}
              aria-label="Sign out"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24">{children}</main>

        <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-border bg-background">
          <ul className="grid grid-cols-5">
            {TABS.map((t) => {
              const active = pathname === t.href;
              const Icon = t.icon;
              return (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    className={cn(
                      "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <Icon className="size-5" />
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </DriverLocationProvider>
  );
}
