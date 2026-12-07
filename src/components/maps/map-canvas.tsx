"use client";
import * as React from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { createRoot } from "react-dom/client";
import { Construction, Container, Flag, Mountain, TriangleAlert, Truck, Warehouse, Waves, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROUTE_COLORS } from "./route-colors";
import type { LatLng } from "@/types";

// Turbopack can't resolve maplibre's inline worker URL; serve the self-contained worker from /public.
maplibregl.setWorkerUrl("/maplibre-worker.js");

/* ponytail: OSM raster tiles for the dev preview. Production needs a tile provider with a usage
 * agreement / key (MapTiler, Protomaps, self-hosted) — see project.txt §MapLibre. */
const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#e8e6e0" } },
    { id: "osm", type: "raster", source: "osm", paint: { "raster-saturation": -0.5, "raster-contrast": 0.05 } },
  ],
};

const CONDITION: Record<string, { color: string; label: string; icon?: LucideIcon }> = {
  good: { color: "#287c61", label: "Good road" },
  fair: { color: "#9aa14a", label: "Fair road" },
  poor: { color: "#c58a32", label: "Poor surface", icon: TriangleAlert },
  very_poor: { color: "#c58a32", label: "Very poor surface", icon: TriangleAlert },
  under_construction: { color: "#c54d43", label: "Roadworks or closure", icon: Construction },
  landslide: { color: "#c54d43", label: "Landslide reported", icon: Mountain },
  flooded: { color: "#35607d", label: "Flooded", icon: Waves },
  caution: { color: "#c58a32", label: "Caution" },
  difficult: { color: "#a35a2a", label: "Difficult road", icon: TriangleAlert },
  blocked: { color: "#c54d43", label: "Blocked", icon: Construction },
};
const DEFAULT_ROAD = { color: "#6b7a86", label: "Unrated road" };
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const STATE_NOTE: Record<string, string> = { active_closure: "active closure", unverified: "unverified report" };

export interface MapMarker {
  id: string;
  lng: number;
  lat: number;
  label: string;
  kind: "warehouse" | "pickup" | "destination" | "vehicle" | "yard";
}

export interface MapCanvasProps {
  center?: LatLng;
  zoom?: number;
  markers?: MapMarker[];
  route?: GeoJSON.LineString | GeoJSON.MultiLineString | null;
  roads?: GeoJSON.FeatureCollection | null;
  showRoads?: boolean;
  onPick?: (p: LatLng) => void;
  /** Fly the camera here whenever it changes. */
  focus?: LatLng | null;
  className?: string;
}

const MARKER: Record<MapMarker["kind"], { color: string; label: string; icon: LucideIcon }> = {
  warehouse: { color: "#34434d", label: "Warehouse", icon: Warehouse },
  pickup: { color: "#287c61", label: "Pickup warehouse", icon: Warehouse },
  destination: { color: "#e87532", label: "Delivery site", icon: Flag },
  vehicle: { color: "#35607d", label: "Vehicle", icon: Truck },
  yard: { color: "#5a4f7c", label: "Transfer yard", icon: Container },
};

const BADGE = { md: ["size-8", "size-4"], sm: ["size-6", "size-3.5"], xs: ["size-5 border", "size-3"] } as const;

function IconBadge({ icon: Icon, color, size = "md", square }: { icon: LucideIcon; color: string; size?: keyof typeof BADGE; square?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center border-2 border-white text-white shadow-[0_2px_6px_rgb(0_0_0/0.35)]",
        square ? "rounded-md" : "rounded-full",
        BADGE[size][0],
      )}
      style={{ background: color }}
    >
      <Icon className={BADGE[size][1]} strokeWidth={2.25} />
    </span>
  );
}

function mountMarker(map: maplibregl.Map, lng: number, lat: number, label: string, node: React.ReactNode) {
  const el = document.createElement("div");
  el.style.cursor = "pointer";
  const root = createRoot(el);
  root.render(node);
  const marker = new maplibregl.Marker({ element: el })
    .setLngLat([lng, lat])
    .setPopup(new maplibregl.Popup({ offset: 18, closeButton: false }).setText(label))
    .addTo(map);
  return () => {
    marker.remove();
    setTimeout(() => root.unmount());
  };
}

export function MapCanvas({
  center = { lat: 27.6935, lng: 85.321 },
  zoom = 11.5,
  markers = [],
  route = null,
  roads = null,
  showRoads = true,
  onPick,
  focus = null,
  className,
}: MapCanvasProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = React.useState(false);
  const onPickRef = React.useRef(onPick);
  React.useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  // init
  React.useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: OSM_STYLE,
      center: [center.lng, center.lat],
      zoom,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      map.addSource("roads", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "roads-line",
        type: "line",
        source: "roads",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-width": 4,
          "line-opacity": 0.9,
          "line-color": [
            "match",
            ["get", "condition"],
            ...Object.entries(CONDITION).flatMap(([k, v]) => [k, v.color]),
            DEFAULT_ROAD.color,
          ] as unknown as maplibregl.ExpressionSpecification,
        },
      });
      map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["match", ["get", "i"], ...ROUTE_COLORS.flatMap((c, i) => [i, c]), ROUTE_COLORS[0]] as unknown as maplibregl.ExpressionSpecification,
          "line-width": 5,
        },
      });
      setReady(true);
    });
    map.on("click", (e: maplibregl.MapMouseEvent) =>
      onPickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }),
    );
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const map = mapRef.current;
    if (map && ready) map.getCanvas().style.cursor = onPick ? "crosshair" : "";
  }, [onPick, ready]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (map && ready && focus) map.flyTo({ center: [focus.lng, focus.lat], zoom: 15, duration: reduceMotion() ? 0 : 900 });
  }, [focus, ready]);

  // roads layer
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("roads") as maplibregl.GeoJSONSource | undefined;
    src?.setData(roads ?? { type: "FeatureCollection", features: [] });
    map.setLayoutProperty("roads-line", "visibility", showRoads && roads ? "visible" : "none");
  }, [roads, showRoads, ready]);

  // route (animated grow)
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("route") as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    const lines = !route ? [] : route.type === "LineString" ? [route.coordinates] : route.coordinates.filter((l) => l.length >= 2);
    if (!route || !lines.length || lines[0].length < 2) {
      src.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const coords = lines.flat();
    const b = coords.reduce(
      (acc, c) => acc.extend(c as [number, number]),
      new maplibregl.LngLatBounds(coords[0] as [number, number], coords[0] as [number, number]),
    );
    map.fitBounds(b, { padding: 70, maxZoom: 14, duration: reduceMotion() ? 0 : 500 });
    const draw = (p: number) =>
      src.setData({
        type: "FeatureCollection",
        features: lines.map((l, i) => ({
          type: "Feature",
          properties: { i: i % ROUTE_COLORS.length },
          geometry: { type: "LineString", coordinates: l.slice(0, Math.max(2, Math.ceil(p * l.length))) },
        })),
      });
    if (reduceMotion()) {
      draw(1);
    } else {
      const start = performance.now();
      const dur = 600;
      let raf = 0;
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / dur);
        draw(p);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  }, [route, ready]);

  // markers
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const removers = markers.map((mk) =>
      mountMarker(map, mk.lng, mk.lat, mk.label, <IconBadge icon={MARKER[mk.kind].icon} color={MARKER[mk.kind].color} />),
    );
    return () => removers.forEach((r) => r());
  }, [markers, ready]);

  // hazard icons at the middle of each flagged road
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !showRoads || !roads) return;
    const removers = roads.features.flatMap((f) => {
      const c = CONDITION[f.properties?.condition];
      if (!c?.icon || f.geometry.type !== "LineString") return [];
      const [lng, lat] = f.geometry.coordinates[Math.floor(f.geometry.coordinates.length / 2)];
      const note = STATE_NOTE[f.properties?.state];
      const label = `${f.properties?.name}: ${c.label.toLowerCase()}${note ? `, ${note}` : ""}`;
      return [mountMarker(map, lng, lat, label, <IconBadge icon={c.icon} color={c.color} size="sm" square />)];
    });
    return () => removers.forEach((r) => r());
  }, [roads, showRoads, ready]);

  const markerKinds = [...new Set(markers.map((m) => m.kind))];
  const conditions =
    showRoads && roads ? [...new Set(roads.features.map((f) => String(f.properties?.condition)))] : [];
  const hasRoute = !!route && route.coordinates.length > 1;

  return (
    <div className={cn("flex flex-col", className)}>
      <div ref={ref} className="min-h-0 flex-1" />
      {markerKinds.length || conditions.length || hasRoute ? (
        <ul aria-label="Map legend" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          {markerKinds.map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <IconBadge icon={MARKER[k].icon} color={MARKER[k].color} size="xs" />
              {MARKER[k].label}
            </li>
          ))}
          {hasRoute ? (
            <li className="flex items-center gap-1.5">
              {ROUTE_COLORS.slice(0, route?.type === "MultiLineString" ? Math.min(route.coordinates.length, ROUTE_COLORS.length) : 1).map((c) => (
                <span key={c} className="h-1.5 w-5 rounded-full" style={{ background: c }} />
              ))}
              {route?.type === "MultiLineString" && route.coordinates.length > 1 ? "Delivery routes" : "Delivery route"}
            </li>
          ) : null}
          {conditions.map((k) => {
            const c = CONDITION[k] ?? DEFAULT_ROAD;
            return (
              <li key={k} className="flex items-center gap-1.5">
                {"icon" in c && c.icon ? (
                  <IconBadge icon={c.icon} color={c.color} size="xs" square />
                ) : (
                  <span className="h-1 w-5 rounded-full" style={{ background: c.color }} />
                )}
                {c.label}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
