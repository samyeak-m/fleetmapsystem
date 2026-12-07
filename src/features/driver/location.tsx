"use client";
import * as React from "react";
import { LocateFixed, LocateOff, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/context";
import { useOrders, useReportLocation } from "@/lib/api/hooks";
import type { Order } from "@/types";

export type LocationStatus = "locating" | "live" | "denied" | "unavailable";

export interface DriverPosition {
  lat: number;
  lng: number;
  accuracy: number;
  speedKmh: number | null;
  heading: number | null;
  at: number;
}

interface LocationState {
  status: LocationStatus;
  position: DriverPosition | null;
  retry: () => void;
}

const LocationContext = React.createContext<LocationState | null>(null);
const noop = () => () => {};

/** Location is always on for drivers: the watch starts with the driver workspace and never stops
 *  while it is open. The only thing that turns it off is the browser's own permission. */
export function DriverLocationProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = React.useState<LocationStatus>("locating");
  const [position, setPosition] = React.useState<DriverPosition | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  const supported = React.useSyncExternalStore(noop, () => "geolocation" in navigator, () => true);

  React.useEffect(() => {
    if (!("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setPosition({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: p.coords.accuracy,
          speedKmh: p.coords.speed == null ? null : p.coords.speed * 3.6,
          heading: p.coords.heading,
          at: p.timestamp,
        });
        setStatus("live");
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) setStatus("denied");
        // Timeouts and lost signal keep the watch running; the last fix stays on screen.
        else setStatus((s) => (s === "live" ? s : "unavailable"));
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [attempt]);

  useReportPosition(position);

  const value = React.useMemo(
    () => ({
      status: supported ? status : ("unavailable" as const),
      position,
      retry: () => {
        setStatus((s) => (s === "live" ? s : "locating"));
        setAttempt((a) => a + 1);
      },
    }),
    [supported, status, position],
  );
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

const REPORT_EVERY_MS = 15_000;
const ON_JOB: Order["status"][] = ["in_transit", "picked_up", "ready_for_pickup", "assigned"];

/** The delivery the driver is working on now: the one already moving beats the ones queued. */
function currentJob(orders: Order[], driverName: string) {
  const mine = orders.filter((o) => o.driverName === driverName && o.assignedVehicle && ON_JOB.includes(o.status));
  return mine.sort((a, b) => ON_JOB.indexOf(a.status) - ON_JOB.indexOf(b.status))[0] ?? null;
}

function useReportPosition(position: DriverPosition | null) {
  const { user } = useAuth();
  const { data: orders } = useOrders();
  const { mutate } = useReportLocation();
  const lastSent = React.useRef(0);
  const job = user && orders ? currentJob(orders, user.name) : null;
  const vehicleId = job?.assignedVehicle?.id;
  const code = job?.code;
  const driverId = user?.id;

  React.useEffect(() => {
    if (!position || !vehicleId || !code || !driverId) return;
    if (position.at - lastSent.current < REPORT_EVERY_MS) return;
    lastSent.current = position.at;
    mutate({ vehicleId, driverId, deliveryId: code, ...position, at: new Date(position.at).toISOString() });
  }, [position, vehicleId, code, driverId, mutate]);
}

export function useDriverLocation() {
  const ctx = React.useContext(LocationContext);
  if (!ctx) throw new Error("useDriverLocation must be used inside DriverLocationProvider");
  return ctx;
}

const COPY: Record<LocationStatus, { title: string; body: string }> = {
  locating: { title: "Finding your location", body: "Allow location when your browser asks. It stays on while you're on duty." },
  live: { title: "Location on", body: "Shared with dispatch while you're on duty." },
  denied: {
    title: "Location is blocked",
    body: "Deliveries need your live location. Allow location for this site in your browser settings, then try again.",
  },
  unavailable: { title: "No GPS signal", body: "Move to open sky or check that location is switched on in your phone settings." },
};

function ago(at: number) {
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  return s < 60 ? `${s} s ago` : `${Math.round(s / 60)} min ago`;
}

export function LocationCard() {
  const { status, position, retry } = useDriverLocation();
  const [, tick] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => {
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, []);

  const bad = status === "denied" || status === "unavailable";
  const Icon = bad ? LocateOff : LocateFixed;
  const copy = COPY[status];

  return (
    <section
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-lg border p-4",
        bad ? "border-destructive/30 bg-destructive/5" : "border-border bg-card",
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full",
          bad ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success",
        )}
      >
        <Icon className={cn("size-4.5", status === "locating" && "motion-safe:animate-pulse")} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{copy.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{copy.body}</p>
        {position && status === "live" ? (
          <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
            Accurate to {Math.round(position.accuracy)} m, updated {ago(position.at)}
          </p>
        ) : null}
      </div>
      {bad ? (
        <Button size="sm" variant="outline" onClick={retry}>
          <RotateCw className="size-3.5" /> Try again
        </Button>
      ) : null}
    </section>
  );
}

export function LocationDot() {
  const { status } = useDriverLocation();
  const label = status === "live" ? "Location on" : status === "locating" ? "Finding location" : "Location off";
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          status === "live" ? "bg-success" : status === "locating" ? "bg-warning" : "bg-destructive",
        )}
      />
      {label}
    </span>
  );
}
