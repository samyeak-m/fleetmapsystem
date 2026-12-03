"use client";
import Link from "next/link";
import { toast } from "sonner";
import { JOBS } from "@/features/driver/jobs";
import { LocationCard } from "@/features/driver/location";
import { MapPin, Navigation, Package, Warehouse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";
import { ReportRoadDialog } from "@/features/create/create-dialogs";

export default function DriverJobs() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold">My jobs</h1>
          <p className="text-sm text-muted-foreground">Assigned deliveries for today.</p>
        </div>
        <ReportRoadDialog reporter="Driver" variant="outline" />
      </div>

      <LocationCard />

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
            <p className="flex items-start gap-2"><Warehouse className="mt-0.5 size-4 text-success" /><span>{j.pickup.name}</span></p>
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-primary" /><span>{j.dest.name}</span></p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" asChild><Link href={`/driver/navigation?job=${j.id}`}><Navigation className="size-4" /> Navigate</Link></Button>
            {j.status === "in_transit" ? (
              <Button asChild><Link href="/driver/proof">Deliver</Link></Button>
            ) : (
              <Button onClick={() => toast.success("Pickup confirmed (demo)")}>Start pickup</Button>
            )}
          </div>
        </div>
      ))}

      <section className="space-y-3 pt-2">
        <h2 className="text-base font-semibold">This week</h2>
        <OverviewDashboard role="driver" compact />
      </section>
    </div>
  );
}
