"use client";
import * as React from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { createRoot } from "react-dom/client";
import { ArrowLeftRight, CircleDot, Construction, Container, Flag, Mountain, TriangleAlert, Truck, Warehouse, Waves, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ALT_ROUTE_COLOR, ROUTE_COLORS } from "./route-colors";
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
      maxzoom: 19,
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
  kind: "warehouse" | "pickup" | "destination" | "vehicle" | "vehicle_estimated" | "exchange" | "yard" | "via";
}

export type RouteChoice = { id: string; line: GeoJSON.Position[] };
const SELECTED_COLOR = "#e87532";

export interface MapCanvasProps {
  center?: LatLng;
  zoom?: number;
  markers?: MapMarker[];
  route?: GeoJSON.LineString | GeoJSON.MultiLineString | null;
  routeLabel?: string;
  /** Routes on offer but not chosen, drawn dashed under the chosen one. */
  alternatives?: RouteChoice[] | null;
  highlight?: string | null;
  onHoverAlternative?: (id: string | null) => void;
  onChooseAlternative?: (id: string) => void;
  roads?: GeoJSON.FeatureCollection | null;
  showRoads?: boolean;
  /** Road conditions follow the route, so draw them over it at the same weight. */
  roadsOnRoute?: boolean;
  onPick?: (p: LatLng) => void;
  /** The marker to enlarge and label, e.g. the row picked in a list beside the map. */
  selected?: string | null;
  onMarkerClick?: (id: string) => void;
  /** Frame every marker whenever nothing is in focus. */
  fitMarkers?: boolean;
  /** Frame the drawn roads whenever no route is shown. */
  fitRoads?: boolean;
  /** Fly the camera here whenever it changes. */
  focus?: (LatLng & { zoom?: number }) | null;
  className?: string;
}

const MARKER: Record<MapMarker["kind"], { color: string; label: string; icon: LucideIcon }> = {
  warehouse: { color: "#34434d", label: "Warehouse", icon: Warehouse },
  pickup: { color: "#287c61", label: "Pickup warehouse", icon: Warehouse },
  destination: { color: "#e87532", label: "Delivery site", icon: Flag },
  vehicle: { color: "#35607d", label: "Vehicle", icon: Truck },
  vehicle_estimated: { color: "#8a99a6", label: "Vehicle, no GPS", icon: Truck },
  exchange: { color: "#c58a32", label: "Truck change", icon: ArrowLeftRight },
  via: { color: "#202a32", label: "Route point", icon: CircleDot },
  yard: { color: "#5a4f7c", label: "Transfer yard", icon: Container },
};

const BADGE = { lg: ["size-11 border-[3px]", "size-5"], md: ["size-8", "size-4"], sm: ["size-6", "size-3.5"], xs: ["size-5 border", "size-3"] } as const;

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

function mountMarker(map: maplibregl.Map, lng: number, lat: number, label: string, node: React.ReactNode, opts: { open?: boolean; onClick?: () => void } = {}) {
  const el = document.createElement("div");
  el.style.cursor = "pointer";
  if (opts.open) el.style.zIndex = "2";
  if (opts.onClick) el.addEventListener("click", opts.onClick);
  const root = createRoot(el);
  root.render(node);
  const marker = new maplibregl.Marker({ element: el })
    .setLngLat([lng, lat])
    .setPopup(new maplibregl.Popup({ offset: opts.open ? 26 : 18, closeButton: false, closeOnClick: !opts.open }).setText(label))
    .addTo(map);
  if (opts.open) marker.togglePopup();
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
  routeLabel,
  alternatives = null,
  highlight = null,
  onHoverAlternative,
  onChooseAlternative,
  roads = null,
  showRoads = true,
  roadsOnRoute = false,
  onPick,
  focus = null,
  selected = null,
  onMarkerClick,
  fitMarkers = false,
  fitRoads = false,
  className,
}: MapCanvasProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = React.useState(false);
  const [only, setOnly] = React.useState<string | null>(null);
  const conditions = showRoads && roads ? [...new Set(roads.features.map((f) => String(f.properties?.condition)))] : [];
  const onlyCondition = only && conditions.includes(only) ? only : null;
  // Over a route every condition at once would hide which route is chosen, so there they show on demand.
  const roadsVisible = showRoads && !!roads && (!roadsOnRoute || !!onlyCondition);
  const handlers = React.useRef({ onPick, onHoverAlternative, onChooseAlternative, onMarkerClick });
  React.useEffect(() => {
    handlers.current = { onPick, onHoverAlternative, onChooseAlternative, onMarkerClick };
  }, [onPick, onHoverAlternative, onChooseAlternative, onMarkerClick]);
  const baseCursor = onPick ? "default" : "";

  // init
  React.useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: OSM_STYLE,
      center: [center.lng, center.lat],
      zoom,
      maxZoom: 20,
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
      map.addSource("alt-routes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "alt-routes-line",
        type: "line",
        source: "alt-routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ALT_ROUTE_COLOR, "line-width": 4, "line-opacity": 0.8, "line-dasharray": [1.2, 1.2] },
      });
      map.addLayer({
        id: "alt-routes-hover",
        type: "line",
        source: "alt-routes",
        layout: { "line-cap": "round", "line-join": "round" },
        filter: ["==", ["get", "id"], ""],
        paint: { "line-color": ALT_ROUTE_COLOR, "line-width": 6 },
      });
      map.addLayer({
        id: "alt-routes-hit",
        type: "line",
        source: "alt-routes",
        paint: { "line-color": ALT_ROUTE_COLOR, "line-width": 16, "line-opacity": 0 },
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
    const altAt = (e: maplibregl.MapMouseEvent) =>
      map.getLayer("alt-routes-hit") ? (map.queryRenderedFeatures(e.point, { layers: ["alt-routes-hit"] })[0]?.properties?.id as string | undefined) : undefined;
    let hovered: string | undefined;
    map.on("mousemove", (e: maplibregl.MapMouseEvent) => {
      const id = altAt(e);
      if (id === hovered) return;
      hovered = id;
      handlers.current.onHoverAlternative?.(id ?? null);
      map.getCanvas().style.cursor = id && handlers.current.onChooseAlternative ? "pointer" : handlers.current.onPick ? "default" : "";
    });
    map.on("mouseout", () => {
      if (hovered) handlers.current.onHoverAlternative?.(null);
      hovered = undefined;
    });
    map.on("click", (e: maplibregl.MapMouseEvent) => {
      const id = altAt(e);
      if (id && handlers.current.onChooseAlternative) return handlers.current.onChooseAlternative(id);
      handlers.current.onPick?.({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });
    mapRef.current = map;
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(ref.current);
    return () => {
      resize.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const map = mapRef.current;
    if (map && ready) map.getCanvas().style.cursor = baseCursor;
  }, [baseCursor, ready]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (map && ready && focus) map.flyTo({ center: [focus.lng, focus.lat], zoom: focus.zoom ?? 15, duration: reduceMotion() ? 0 : 900 });
  }, [focus, ready]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !fitMarkers || focus || markers.length < 2) return;
    const b = new maplibregl.LngLatBounds();
    for (const m of markers) b.extend([m.lng, m.lat]);
    map.fitBounds(b, { padding: 60, maxZoom: 13, duration: reduceMotion() ? 0 : 700 });
  }, [fitMarkers, markers, focus, ready]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !fitRoads || route || focus) return;
    const pts = roads?.features.flatMap((f) => (f.geometry.type === "LineString" ? f.geometry.coordinates : [])) ?? [];
    if (pts.length < 2) return;
    const b = pts.reduce((acc, c) => acc.extend(c as [number, number]), new maplibregl.LngLatBounds(pts[0] as [number, number], pts[0] as [number, number]));
    map.fitBounds(b, { padding: 40, maxZoom: 11, duration: reduceMotion() ? 0 : 500 });
  }, [fitRoads, roads, route, focus, ready]);

  // roads layer
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("roads") as maplibregl.GeoJSONSource | undefined;
    src?.setData(roads ?? { type: "FeatureCollection", features: [] });
    map.setLayoutProperty("roads-line", "visibility", roadsVisible ? "visible" : "none");
    map.setPaintProperty("roads-line", "line-width", roadsOnRoute ? 5 : 4);
    if (roadsOnRoute) map.moveLayer("roads-line");
    else map.moveLayer("roads-line", "alt-routes-line");
  }, [roads, roadsVisible, roadsOnRoute, ready]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (map && ready) map.setFilter("roads-line", onlyCondition ? ["==", ["get", "condition"], onlyCondition] : null);
  }, [onlyCondition, ready]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("alt-routes") as maplibregl.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: (alternatives ?? []).map((a) => ({ type: "Feature", properties: { id: a.id }, geometry: { type: "LineString", coordinates: a.line } })),
    });
  }, [alternatives, ready]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (map && ready) map.setFilter("alt-routes-hover", ["==", ["get", "id"], highlight ?? ""]);
  }, [highlight, ready]);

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
      mk.id === selected
        ? mountMarker(map, mk.lng, mk.lat, mk.label, <IconBadge icon={MARKER[mk.kind].icon} color={SELECTED_COLOR} size="lg" />, {
            open: true,
            onClick: () => handlers.current.onMarkerClick?.(mk.id),
          })
        : mountMarker(map, mk.lng, mk.lat, mk.label, <IconBadge icon={MARKER[mk.kind].icon} color={MARKER[mk.kind].color} />, {
            onClick: () => handlers.current.onMarkerClick?.(mk.id),
          }),
    );
    return () => removers.forEach((r) => r());
  }, [markers, selected, ready]);

  // hazard icons at the middle of each flagged road
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !roadsVisible || !roads) return;
    const removers = roads.features.flatMap((f) => {
      if (onlyCondition && f.properties?.condition !== onlyCondition) return [];
      const c = CONDITION[f.properties?.condition];
      if (!c?.icon || f.geometry.type !== "LineString") return [];
      const [lng, lat] = f.geometry.coordinates[Math.floor(f.geometry.coordinates.length / 2)];
      const note = STATE_NOTE[f.properties?.state];
      const label = `${f.properties?.name}: ${c.label.toLowerCase()}${note ? `, ${note}` : ""}`;
      return [mountMarker(map, lng, lat, label, <IconBadge icon={c.icon} color={c.color} size="sm" square />)];
    });
    return () => removers.forEach((r) => r());
  }, [roads, roadsVisible, onlyCondition, ready]);

  const markerKinds = [...new Set(markers.map((m) => m.kind))];
  const hasRoute = !!route && route.coordinates.length > (route.type === "MultiLineString" ? 0 : 1);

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
              {routeLabel ?? (route?.type === "MultiLineString" && route.coordinates.length > 1 ? "Delivery routes" : "Delivery route")}
            </li>
          ) : null}
          {alternatives?.length ? (
            <li className="flex items-center gap-1.5">
              <span className="h-0 w-5 border-t-2 border-dashed" style={{ borderColor: ALT_ROUTE_COLOR }} />
              Other route options
            </li>
          ) : null}
          {conditions.map((k) => {
            const c = CONDITION[k] ?? DEFAULT_ROAD;
            return (
              <li key={k}>
                <button
                  type="button"
                  aria-pressed={onlyCondition === k}
                  title={
                    onlyCondition === k
                      ? roadsOnRoute ? "Hide road conditions" : "Show all road conditions"
                      : roadsOnRoute ? `Show ${c.label.toLowerCase()} on the route` : `Show only ${c.label.toLowerCase()}`
                  }
                  onClick={() => setOnly(onlyCondition === k ? null : k)}
                  className={cn(
                    "-mx-1.5 flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors hover:bg-muted hover:text-foreground",
                    onlyCondition === k && "bg-muted font-medium text-foreground",
                    onlyCondition && onlyCondition !== k && "opacity-40",
                  )}
                >
                  {"icon" in c && c.icon ? (
                    <IconBadge icon={c.icon} color={c.color} size="xs" square />
                  ) : (
                    <span className="h-1 w-5 rounded-full" style={{ background: c.color }} />
                  )}
                  {c.label}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
