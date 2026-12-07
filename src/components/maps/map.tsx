"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

export type { MapCanvasProps, MapMarker, RouteChoice } from "./map-canvas";

/** SSR-off wrapper — MapLibre needs the browser DOM. */
export const MapCanvas = dynamic(() => import("./map-canvas").then((m) => m.MapCanvas), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});
