"use client";
import * as React from "react";
import { Plus, Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormDialog, type Values } from "@/features/create/create-dialogs";
import { useCreateCategory, useNetwork, useUpdateCategory } from "@/lib/api/haul-hooks";
import { formatNPR, formatNumber } from "@/lib/formatting";
import { CATEGORY_RANK } from "@/lib/network/constants";
import { CATEGORY_LIMITS } from "@/lib/network/limits";
import type { RoadSegment, TransferPoint, VehicleCategory } from "@/lib/network/types";

type LimitKey = Exclude<keyof VehicleCategory, "id" | "code" | "name" | "wheel_count" | "sort_order">;
const FIELDS = Object.entries(CATEGORY_LIMITS) as [LimitKey, [string, number, number]][];
const n = (v: number, unit = "") => `${formatNumber(v, v % 1 ? 1 : 0)}${unit}`;

export default function TruckLimitsPage() {
  const { data, isLoading } = useNetwork();
  const classes = React.useMemo(() => [...(data?.categories ?? [])].sort((a, b) => b.wheel_count - a.wheel_count), [data]);
  const longest = Math.max(1, ...classes.map((c) => c.length_m));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Truck limits"
        badge={data ? <span className="text-sm text-muted-foreground">{formatNumber(classes.length)} classes</span> : undefined}
        action={data ? <AddClass /> : undefined}
      />
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}</div>
      ) : (
        <ol className="space-y-3">
          {classes.map((c) => (
            <ClassCard key={c.id} c={c} longest={longest} roads={data?.segments ?? []} yards={data?.transfer_points ?? []} />
          ))}
        </ol>
      )}
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="whitespace-nowrap font-mono font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{title}</p>
      <dl className="divide-y divide-border/60 text-sm">{children}</dl>
    </div>
  );
}

function ClassCard({ c, longest, roads, yards }: { c: VehicleCategory; longest: number; roads: RoadSegment[]; yards: TransferPoint[] }) {
  const open = roads.filter((s) => s.passability !== "blocked");
  const allowed = open.filter((s) => (CATEGORY_RANK[s.max_vehicle_category] ?? 0) >= (CATEGORY_RANK[c.code] ?? 0));
  const allowedKm = allowed.reduce((t, s) => t + s.distance_km, 0);
  const atYards = yards.filter((y) => y.supported_categories.includes(c.code)).length;
  const share = open.length ? allowed.length / open.length : 0;

  return (
    <li className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span title={`${c.wheel_count} wheels`} aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 font-mono text-sm font-semibold text-primary">
            {c.wheel_count}
          </span>
          <h3 className="min-w-0 font-semibold leading-snug">{c.name}</h3>
        </div>
        <EditClass category={c} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="flex items-center gap-2" title={`${n(c.length_m, " m")} long`}>
          <div className="h-2.5 min-w-0 flex-1 rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary/70" style={{ width: `${(c.length_m / longest) * 100}%` }} />
          </div>
          <Truck className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">{n(c.length_m, " m")} long</span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="rounded-md bg-muted px-2 py-1">
            Allowed on <span className="font-medium tabular-nums">{formatNumber(allowed.length)}</span> of {formatNumber(open.length)} open roads ({formatNumber(share * 100, 0)}%, {formatNumber(allowedKm, 0)} km)
          </span>
          <span className="rounded-md bg-muted px-2 py-1">
            Changes trucks at <span className="font-medium tabular-nums">{formatNumber(atYards)}</span> {atYards === 1 ? "yard" : "yards"}
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-x-8 gap-y-4 border-t border-border pt-4 sm:grid-cols-2 xl:grid-cols-4">
        <Group title="Carries">
          <Spec label="Payload" value={`${formatNumber(c.max_payload_kg)} kg`} />
          <Spec label="Unladen weight" value={n(c.tare_tonnes, " t")} />
          <Spec label="Axle load" value={n(c.axle_load_tonnes, " t")} />
        </Group>
        <Group title="Size">
          <Spec label="Length × width" value={`${n(c.length_m)} × ${n(c.width_m)} m`} />
          <Spec label="Height" value={n(c.height_m, " m")} />
          <Spec label="Turning radius" value={n(c.turning_radius_m, " m")} />
        </Group>
        <Group title="Mountain roads">
          <Spec label="Steepest gradient" value={n(c.max_gradient_percent, "%")} />
          <Spec label="Side clearance" value={n(c.required_clearance_m, " m")} />
          <Spec label="Speed factor" value={formatNumber(c.speed_factor, 2)} />
        </Group>
        <Group title="Running cost">
          <Spec label="Fuel" value={`${n(c.fuel_consumption_l_per_100km)} l per 100 km`} />
          <Spec label="Operating cost" value={`${formatNPR(c.base_operating_cost_per_km)} per km`} />
        </Group>
      </div>
    </li>
  );
}

const limitFields = (from?: VehicleCategory) =>
  FIELDS.map(([k, [label, min, max]]) => ({
    name: k,
    label,
    type: "number" as const,
    required: true,
    min,
    max,
    step: "any",
    half: true,
    placeholder: `${n(min)} to ${n(max)}`,
    defaultValue: from ? String(from[k]) : undefined,
  }));
const limitValues = (v: Values) => Object.fromEntries(FIELDS.map(([k]) => [k, Number(v[k])])) as Record<LimitKey, number>;

function EditClass({ category }: { category: VehicleCategory }) {
  const update = useUpdateCategory();
  return (
    <FormDialog
      title={`Edit ${category.name}`}
      description="Routes planned after this use the new limits. Booked deliveries keep their plan."
      trigger={<Button size="sm" variant="outline">Edit</Button>}
      submitLabel="Save limits"
      successMessage={`${category.name} limits saved.`}
      columns={3}
      fields={[{ name: "name", label: "Name", required: true, defaultValue: category.name, span: 2 }, ...limitFields(category)]}
      onSubmit={(v) => update.mutateAsync({ id: category.id, name: v.name, ...limitValues(v) })}
    />
  );
}

function AddClass() {
  const create = useCreateCategory();
  return (
    <FormDialog
      title="Add truck class"
      description="Classes rank by wheel count. Yards that already take a larger and a smaller class will take this one too."
      trigger={
        <Button>
          <Plus />
          Add truck class
        </Button>
      }
      submitLabel="Add class"
      successMessage="Truck class added."
      columns={3}
      fields={[
        { name: "name", label: "Name", required: true, placeholder: "8-wheel tipper", span: 2 },
        { name: "wheel_count", label: "Wheels", type: "number", required: true, min: 3, max: 40, step: "1", half: true },
        ...limitFields(),
      ]}
      onSubmit={(v) => create.mutateAsync({ name: v.name, wheel_count: Number(v.wheel_count), ...limitValues(v) })}
    />
  );
}
