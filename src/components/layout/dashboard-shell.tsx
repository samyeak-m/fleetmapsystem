"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronsLeft, LogOut, Menu, PanelLeft, Repeat, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_HOME, ROLE_LABEL, useAuth } from "@/lib/auth/context";
import type { Role } from "@/types";
import { NAV, ROLE_WORKSPACE_TITLE, type NavGroup } from "./nav-config";

const ALL_ROLES: Role[] = ["buyer", "supplier", "transport", "dispatcher", "admin", "driver"];

function NavLinks({
  nav,
  pathname,
  collapsed,
  onNavigate,
}: {
  nav: NavGroup[];
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  // longest-prefix active match
  const hrefs = nav.flatMap((g) => g.items.map((i) => i.href));
  const active = hrefs
    .filter((h) => pathname === h || pathname.startsWith(h + "/"))
    .sort((a, b) => b.length - a.length)[0];
  const activeGroup = nav.find((g) => g.items.some((i) => i.href === active))?.label ?? null;
  const [openGroup, setOpenGroup] = React.useState<string | null>(activeGroup);
  const [shownFor, setShownFor] = React.useState(activeGroup);
  if (activeGroup !== shownFor) {
    setShownFor(activeGroup);
    if (activeGroup) setOpenGroup(activeGroup);
  }
  const [query, setQuery] = React.useState("");
  const searchable = !collapsed && nav.some((g) => g.collapsible);
  const q = searchable ? query.trim().toLowerCase() : "";

  const groups = nav
    .map((g) => ({
      ...g,
      items: q ? g.items.filter((i) => i.label.toLowerCase().includes(q) || g.label?.toLowerCase().includes(q)) : g.items,
    }))
    .filter((g) => g.items.length);

  return (
    <nav className="flex flex-col gap-5">
      {searchable ? (
        <div className="relative">
          <label htmlFor="nav-search" className="sr-only">Search pages</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sidebar-foreground/40" />
          <input
            id="nav-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search pages"
            autoComplete="off"
            className="h-9 w-full rounded-md border border-sidebar-border bg-sidebar-accent/40 pl-9 pr-3 text-sm text-sidebar-accent-foreground placeholder:text-sidebar-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary"
          />
        </div>
      ) : null}
      {q && !groups.length ? <p className="px-3 text-sm text-sidebar-foreground/50">No pages match.</p> : null}
      {groups.map((group, gi) => {
        const folds = !!group.collapsible && !collapsed && !q;
        const open = !folds || openGroup === group.label;
        const listId = `nav-group-${gi}`;
        return (
          <div key={group.label ?? gi}>
            {group.label && !collapsed ? (
              folds ? (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={listId}
                  onClick={() => setOpenGroup(open ? null : group.label!)}
                  className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                >
                  {group.label}
                  <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
                </button>
              ) : (
                <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                  {group.label}
                </p>
              )
            ) : null}
            {open ? (
              <ul id={listId} className={cn("flex flex-col gap-0.5", folds && "mt-1")}>
                {group.items.map((item) => {
                  const isActive = item.href === active;
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          if (group.collapsible) setOpenGroup(group.label!);
                          setQuery("");
                          onNavigate?.();
                        }}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                          collapsed && "justify-center px-0",
                          isActive
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <span className={cn("flex items-center", isActive && "text-sidebar-primary")}>
                          <Icon className="size-4.5 shrink-0" />
                        </span>
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

function RoleSwitcher() {
  const { user, setRole } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Repeat className="size-4" />
          <span className="hidden sm:inline">{ROLE_LABEL[user.role]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {ALL_ROLES.map((r) => (
          <DropdownMenuItem key={r} onClick={() => { setRole(r); router.push(ROLE_HOME[r]); }}>
            {ROLE_LABEL[r]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const nav = NAV[role];
  const title = ROLE_WORKSPACE_TITLE[role];
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const sidebarInner = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className={cn("flex h-16 items-center border-b border-sidebar-border px-4", collapsed && "justify-center px-0")}>
        {collapsed ? (
          <Link href="/" className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" className="size-5" fill="none"><path d="M3 20h18M5 20V9l7-4 7 4v11M9 20v-5h6v5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
          </Link>
        ) : (
          <Logo tone="light" />
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <NavLinks nav={nav} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} />
      </div>
      <div className="border-t border-sidebar-border p-3">
        {!collapsed && user ? (
          <div className="mb-2 px-1">
            <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{user.name}</p>
            <p className="truncate text-xs text-sidebar-foreground/50">{user.email}</p>
          </div>
        ) : null}
        <button
          onClick={() => { signOut(); router.push("/login"); }}
          className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground", collapsed && "justify-center px-0")}
          title="Sign out"
        >
          <LogOut className="size-4.5" />
          {!collapsed ? "Sign out" : null}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 border-r border-sidebar-border transition-[width] duration-200 lg:block", collapsed ? "w-[72px]" : "w-64")}>
        {sidebarInner(collapsed)}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <Button variant="ghost" size="icon-sm" className="hidden lg:inline-flex" onClick={() => setCollapsed((c) => !c)} aria-label="Toggle sidebar">
            {collapsed ? <PanelLeft className="size-4" /> : <ChevronsLeft className="size-4" />}
          </Button>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-sidebar-border p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              {sidebarInner(false, () => setMobileOpen(false))}
            </SheetContent>
          </Sheet>

          <h1 className="truncate font-sans text-base font-semibold">{title}</h1>
          <div className="ml-auto flex items-center gap-2">
            <RoleSwitcher />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
