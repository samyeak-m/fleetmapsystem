"use client";
import * as React from "react";
import { Radio, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { buildRouteGeometry, VALLEY_CENTER } from "@/mocks/geo";
import { formatDateTime } from "@/lib/formatting";

const origin = { lat: 27.6766, lng: 85.3878 }; // Himalaya depot
const destination = { lat: 27.6758, lng: 85.3085 }; // Jhamsikhel
const { geometry } = buildRouteGeometry(origin, destination);
const progress = 0.62;
const idx = Math.floor(geometry.coordinates.length * progress);
const pos = geometry.coordinates[Math.min(idx, geometry.coordinates.length - 1)];
const lastUpdate = new Date(Date.now() - 7 * 60 * 1000).toISOString();

export default function BuyerTrackingPage() {
  const markers: MapMarker[] = [
    { id: "o", lng: origin.lng, lat: origin.lat, label: "Pickup — Himalaya Depot", kind: "pickup" },
    { id: "d", lng: destination.lng, lat: destination.lat, label: "Destination — Jhamsikhel", kind: "destination" },
    { id: "v", lng: pos[0], lat: pos[1], label: "BA 5 CHA 4420 · last recorded", kind: "vehicle" },
  ];

  return (
    <div>
      <PageHeader title="Live tracking" description="Follow active deliveries on the map." />

      <div className="mb-4 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
        <p>
          Live GPS feed is not connected in this development preview. The map shows the{" "}
          <strong>last recorded position</strong>, not a live one. In production this connects to the
          driver&rsquo;s device over a real-time channel.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="h-[460px] overflow-hidden rounded-lg border border-border shadow-xs">
          <MapCanvas center={VALLEY_CENTER} zoom={12.5} markers={markers} route={geometry} roads={null} showRoads={false} className="size-full" />
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-semibold">ORD-2041</span>
              <Badge variant="info"><Radio className="size-3" /> In transit</Badge>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              {[
                ["Product", "OPC 53-grade cement · 200 bags"],
                ["Vehicle", "Mini truck · BA 5 CHA 4420"],
                ["Driver", "Ram Bahadur"],
                ["Destination", "Jhamsikhel, Lalitpur"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                <span>Route progress</span>
                <span>{Math.round(progress * 100)}%</span>
              </div>
              <Progress value={progress * 100} />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Last recorded position: {formatDateTime(lastUpdate)} (Asia/Kathmandu). Not live.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
