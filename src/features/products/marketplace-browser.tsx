"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";
import { useCategories, useProducts, useSuppliers } from "@/lib/api/hooks";
import type { ProductQuery } from "@/lib/api/types";
import { ProductCard } from "@/components/marketplace/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { cn } from "@/lib/utils";

const DISTRICTS = ["Kathmandu", "Lalitpur", "Bhaktapur"];
const AVAIL = [
  { v: "in_stock", l: "In stock" },
  { v: "low_stock", l: "Low stock" },
  { v: "made_to_order", l: "Made to order" },
];
const PER_PAGE = 9;

export function MarketplaceBrowser() {
  const params = useSearchParams();
  const { data: categories } = useCategories();
  const { data: suppliers } = useSuppliers();

  const [q, setQ] = React.useState("");
  const [categoryId, setCategoryId] = React.useState(params.get("category") ?? "");
  const [kind, setKind] = React.useState<string>(params.get("kind") ?? "");
  const [supplierId, setSupplierId] = React.useState(params.get("supplier") ?? "");
  const [district, setDistrict] = React.useState("");
  const [availability, setAvailability] = React.useState("");
  const [sort, setSort] = React.useState<ProductQuery["sort"]>("relevance");
  const [view, setView] = React.useState<"grid" | "list">("grid");
  const [page, setPage] = React.useState(1);

  // reset to page 1 when filters change
  // eslint-disable-next-line react-hooks/set-state-in-effect -- derived reset: new filter set invalidates the current page
  React.useEffect(() => setPage(1), [q, categoryId, kind, supplierId, district, availability, sort]);

  const query: ProductQuery = {
    q: q || undefined,
    categoryId: categoryId || undefined,
    kind: (kind || undefined) as ProductQuery["kind"],
    supplierId: supplierId || undefined,
    district: district || undefined,
    availability: availability || undefined,
    sort,
    page,
    perPage: PER_PAGE,
  };
  const { data, isLoading } = useProducts(query);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PER_PAGE)) : 1;
  const hasFilters = !!(categoryId || kind || supplierId || district || availability || q);

  function clearAll() {
    setQ(""); setCategoryId(""); setKind(""); setSupplierId(""); setDistrict(""); setAvailability("");
  }

  const Filters = (
    <div className="flex flex-col gap-5">
      <FilterGroup label="Type">
        <Chips
          value={kind}
          onChange={setKind}
          options={[{ v: "", l: "All" }, { v: "material", l: "Materials" }, { v: "machinery", l: "Machinery" }]}
        />
      </FilterGroup>
      <FilterGroup label="Category">
        <div className="flex flex-col gap-1">
          <FilterRow active={!categoryId} onClick={() => setCategoryId("")}>All categories</FilterRow>
          {categories?.map((c) => (
            <FilterRow key={c.id} active={categoryId === c.id} onClick={() => setCategoryId(c.id)}>
              {c.name} <span className="text-xs text-muted-foreground">{c.productCount}</span>
            </FilterRow>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup label="District">
        <Chips value={district} onChange={setDistrict} options={[{ v: "", l: "All" }, ...DISTRICTS.map((d) => ({ v: d, l: d }))]} />
      </FilterGroup>
      <FilterGroup label="Availability">
        <Chips value={availability} onChange={setAvailability} options={[{ v: "", l: "Any" }, ...AVAIL.map((a) => ({ v: a.v, l: a.l }))]} />
      </FilterGroup>
      <FilterGroup label="Supplier">
        <Select value={supplierId || "all"} onValueChange={(v) => setSupplierId(v === "all" ? "" : v)}>
          <SelectTrigger size="sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All suppliers</SelectItem>
            {suppliers?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterGroup>
      {hasFilters ? (
        <Button variant="ghost" size="sm" onClick={clearAll} className="justify-start">
          <X className="size-4" /> Clear filters
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-lg border border-border bg-card p-5 shadow-xs">{Filters}</div>
      </aside>

      <div>
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search materials, machinery, suppliers…" className="pl-9" />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as ProductQuery["sort"])}>
            <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">Relevance</SelectItem>
              <SelectItem value="price_asc">Price: low to high</SelectItem>
              <SelectItem value="price_desc">Price: high to low</SelectItem>
              <SelectItem value="name">Name</SelectItem>
            </SelectContent>
          </Select>
          <div className="hidden rounded-md border border-border p-0.5 sm:flex">
            <button onClick={() => setView("grid")} className={cn("flex size-8 items-center justify-center rounded", view === "grid" ? "bg-accent text-foreground" : "text-muted-foreground")} aria-label="Grid view"><LayoutGrid className="size-4" /></button>
            <button onClick={() => setView("list")} className={cn("flex size-8 items-center justify-center rounded", view === "list" ? "bg-accent text-foreground" : "text-muted-foreground")} aria-label="List view"><List className="size-4" /></button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading…" : `${data?.total ?? 0} result${(data?.total ?? 0) === 1 ? "" : "s"}`}
          </p>
          <details className="lg:hidden">
            <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-medium"><SlidersHorizontal className="size-4" /> Filters</summary>
            <div className="mt-3 rounded-lg border border-border bg-card p-4">{Filters}</div>
          </details>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className={cn("mt-5 grid gap-4", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1")}>
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-lg" />)}
          </div>
        ) : data && data.items.length ? (
          <div className={cn("mt-5 grid gap-4", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1")}>
            {data.items.map((p, i) => <ProductCard key={p.id} product={p} preload={i < 3} />)}
          </div>
        ) : (
          <EmptyState className="mt-5" icon={<Search />} title="No products match" description="Try removing a filter or searching a broader term." action={hasFilters ? <Button variant="outline" size="sm" onClick={clearAll}>Clear filters</Button> : undefined} />
        )}

        {/* Pagination */}
        {data && totalPages > 1 ? (
          <div className="mt-8 flex items-center justify-center gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <Button key={i} variant={page === i + 1 ? "default" : "outline"} size="icon-sm" onClick={() => setPage(i + 1)}>{i + 1}</Button>
            ))}
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function FilterRow({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn("flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors", active ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/60")}>
      <span className="inline-flex items-center gap-2">{children}</span>
    </button>
  );
}

function Chips({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { v: string; l: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.v} onClick={() => onChange(o.v)} className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", value === o.v ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-accent")}>
          {o.l}
        </button>
      ))}
    </div>
  );
}
