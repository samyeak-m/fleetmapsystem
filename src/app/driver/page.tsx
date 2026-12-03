"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MapPin, Navigation, Package, Warehouse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

const JOBS = [
  {
    id: "ORD-2041", product: "OPC 53-grade cement · 200 bags",
    pickup: "Himalaya Depot, Sano Thimi", dest: "Jhamsikhel, Lalitpur", status: "in_transit" as const,
  },
  {
    id: "ORD-2047", product: "Crushed stone 20 mm · 10 m³",
    pickup: "Valley Aggregates, Chobhar", dest: "Koteshwor, Kathmandu", status: "assigned" as const,
  },
];

export default function DriverJobs() {
  const [sharing, setSharing] = React.useState(false);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold">My jobs</h1>
        <p className="text-sm text-muted-foreground">Assigned deliveries for today.</p>
      </div>

      <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
        <div>
          <p className="text-sm font-medium">Share my location</p>
          <p className="text-xs text-muted-foreground">
            {sharing ? "Sharing while a delivery is active." : "Off — turn on to share GPS during delivery."}
          </p>
        </div>
        <Switch
          checked={sharing}
          onCheckedChange={(v) => { setSharing(v); toast(v ? "Location sharing on (demo)" : "Location sharing off"); }}
        />
      </label>

      {JOBS.map((j) => (
        <div key={j.id} className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm font-semibold">{j.id}</span>
            <Badge variant={j.status === "in_transit" ? "info" : "secondary"}>
              {j.status === "in_transit" ? "In transit" : "Assigned"}
            </Badge>
          </div>
          <p className="mt-2 flex items-center gap-2 text-sm font-medium"><Package className="size-4 text-muted-foreground" />{j.product}</p>
          <div className="mt-3 space-y-1.5 text-sm">
            <p className="flex items-start gap-2"><Warehouse className="mt-0.5 size-4 text-success" /><span>{j.pickup}</span></p>
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-primary" /><span>{j.dest}</span></p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" asChild><Link href="/driver/navigation"><Navigation className="size-4" /> Navigate</Link></Button>
            {j.status === "in_transit" ? (
              <Button asChild><Link href="/driver/proof">Deliver</Link></Button>
            ) : (
              <Button onClick={() => toast.success("Pickup confirmed (demo)")}>Start pickup</Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
