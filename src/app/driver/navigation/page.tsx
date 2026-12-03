"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Flag, Info, TriangleAlert, Warehouse } from "lucide-react";
import type { LatLng } from "@/types";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoadStateBadge } from "@/components/logistics/fleet-tables";
import { JOBS } from "@/features/driver/jobs";
import { useDriverLocation } from "@/features/driver/location";
import { useRoadConditions } from "@/lib/api/hooks";
import { formatDistanceKm, formatDuration, sentenceFromSnake } from "@/lib/formatting";
import { routeOnRoads } from "@/mocks/geo";
import { cn } from "@/lib/utils";

const VALLEY = { minLat: 27.5, maxLat: 27.85, minLng: 85.15, maxLng: 85.6 };
const inValley = (p: LatLng) => p.lat >= VALLEY.minLat && p.lat <= VALLEY.maxLat && p.lng >= VALLEY.minLng && p.lng <= VALLEY.maxLng;
// ~110 m steps, so a moving truck doesn't re-route on every GPS tick.
const snap = (p: LatLng): LatLng => ({ lat: Math.round(p.lat * 1000) / 1000, lng: Math.round(p.lng * 1000) / 1000 });
const AVG_KMH = 24;

function Navigation() {
  const router = useRouter();
  const params = useSearchParams();
  const job = JOBS.find((j) => j.id === params.get("job")) ?? JOBS.find((j) => j.status === "in_transit") ?? JOBS[0];
  const { status, position } = useDriverLocation();
  const { data: roads } = useRoadConditions();

  const here = position && inValley(position) ? snap(position) : null;
  const stop = job.status === "in_transit" ? { ...job.dest, kind: "Delivery site" } : { ...job.pickup, kind: "Pickup" };
  const from = here ?? job.pickup.at;
  const to = here ? stop.at : job.dest.at;

  // ponytail: dev-preview routing straight from the browser; the backend routing endpoint replaces it.
  const route = useQuery({
    queryKey: ["driver-route", from, to],
    queryFn: () => routeOnRoads(from, to),
    staleTime: Infinity,
  });

  const markers: MapMarker[] = [
    { id: "pickup", kind: "pickup", label: job.pickup.name, ...job.pickup.at },
    { id: "dest", kind: "destination", label: job.dest.name, ...job.dest.at },
    ...(position && here ? [{ id: "me", kind: "vehicle" as const, label: "You", lat: position.lat, lng: position.lng }] : []),
  ];
  const alerts = (roads ?? []).filter((r) => r.state === "active_closure" || r.state === "unverified");
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${stop.at.lat},${stop.at.lng}&travelmode=driving`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold">Navigation</h1>
        <p className="text-sm text-muted-foreground">Route to your next stop.</p>
      </div>

      <div role="tablist" aria-label="Job" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {JOBS.map((j) => (
          <button
            key={j.id}
            role="tab"
            aria-selected={j.id === job.id}
            onClick={() => router.replace(`/driver/navigation?job=${j.id}`)}
            className={cn(
              "rounded-md px-3 py-2 text-left text-xs transition-colors",
              j.id === job.id ? "bg-card shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="block font-mono font-semibold">{j.id}</span>
            <span className="block">{j.status === "in_transit" ? "In transit" : "Assigned"}</span>
          </button>
        ))}
      </div>

      <div className="h-[340px] overflow-hidden rounded-lg border border-border">
        <MapCanvas center={stop.at} zoom={12.5} markers={markers} route={route.data?.geometry ?? null} className="size-full" />
      </div>

      <section className="rounded-lg border border-border bg-card p-4 shadow-xs">
        <p className="text-xs text-muted-foreground">Next stop: {stop.kind.toLowerCase()}</p>
        <p className="mt-1 flex items-center gap-2 font-semibold">
          {stop.kind === "Pickup" ? <Warehouse className="size-4 text-success" /> : <Flag className="size-4 text-primary" />}
          {stop.name}
        </p>
        {route.data ? (
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs text-muted-foreground">{here ? "Distance" : "Full trip"}</dt>
              <dd className="font-mono text-lg font-semibold">{formatDistanceKm(route.data.distanceKm)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Drive time, about</dt>
              <dd className="font-mono text-lg font-semibold">{formatDuration((route.data.distanceKm / AVG_KMH) * 60)}</dd>
            </div>
          </dl>
        ) : (
          <Skeleton className="mt-3 h-12" />
        )}
        {here ? null : (
          <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0" />
            {status === "live"
              ? "You're outside the Kathmandu valley service area, so this shows the full trip from pickup to delivery site."
              : "Waiting for your location. Until then this shows the full trip from pickup to delivery site."}
          </p>
        )}
        {route.data ? <p className="mt-2 text-[11px] text-muted-foreground">{route.data.source}</p> : null}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" asChild>
            <a href={directions} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" /> Google Maps
            </a>
          </Button>
          {job.status === "in_transit" ? (
            <Button asChild>
              <Link href="/driver/proof">Deliver</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link href="/driver">Back to jobs</Link>
            </Button>
          )}
        </div>
      </section>

      {alerts.length ? (
        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <TriangleAlert className="size-4 text-warning" /> Road alerts in the valley
          </h2>
          <ul className="mt-3 grid gap-2.5">
            {alerts.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.roadName}</span>
                  <span className="block text-xs text-muted-foreground">{sentenceFromSnake(r.condition)}</span>
                </span>
                <RoadStateBadge state={r.state} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default function DriverNavigationPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-[480px] rounded-lg" />}>
      <Navigation />
    </React.Suspense>
  );
}
