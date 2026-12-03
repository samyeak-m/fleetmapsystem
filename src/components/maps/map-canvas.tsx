"use client";
import * as React from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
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

const CONDITION_COLOR: Record<string, string> = {
  good: "#287c61",
  fair: "#9aa14a",
  poor: "#c58a32",
  very_poor: "#c58a32",
  under_construction: "#c54d43",
  landslide: "#c54d43",
  flooded: "#35607d",
  default: "#6b7a86",
};

export interface MapMarker {
  id: string;
  lng: number;
  lat: number;
  label: string;
  kind: "warehouse" | "pickup" | "destination" | "vehicle";
}

export interface MapCanvasProps {
  center?: LatLng;
  zoom?: number;
  markers?: MapMarker[];
  route?: GeoJSON.LineString | null;
  roads?: GeoJSON.FeatureCollection | null;
  showRoads?: boolean;
  onPick?: (p: LatLng) => void;
  className?: string;
}

const MARKER_COLOR: Record<MapMarker["kind"], string> = {
  warehouse: "#34434d",
  pickup: "#287c61",
  destination: "#e87532",
  vehicle: "#35607d",
};

export function MapCanvas({
  center = { lat: 27.6935, lng: 85.321 },
  zoom = 11.5,
  markers = [],
  route = null,
  roads = null,
  showRoads = true,
  onPick,
  className,
}: MapCanvasProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const markerObjs = React.useRef<maplibregl.Marker[]>([]);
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
            ...Object.entries(CONDITION_COLOR).flatMap(([k, v]) => (k === "default" ? [] : [k, v])),
            CONDITION_COLOR.default,
          ] as unknown as maplibregl.ExpressionSpecification,
        },
      });
      map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#e87532", "line-width": 5 },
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
    if (!route || route.coordinates.length < 2) {
      src.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const coords = route.coordinates;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      src.setData({ type: "Feature", geometry: route, properties: {} });
    } else {
      const start = performance.now();
      const dur = 600;
      let raf = 0;
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / dur);
        const n = Math.max(2, Math.ceil(p * coords.length));
        src.setData({
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: coords.slice(0, n) },
        });
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }

    const b = coords.reduce(
      (acc, c) => acc.extend(c as [number, number]),
      new maplibregl.LngLatBounds(coords[0] as [number, number], coords[0] as [number, number]),
    );
    map.fitBounds(b, { padding: 70, maxZoom: 14, duration: 500 });
  }, [route, ready]);

  // markers
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    markerObjs.current.forEach((m) => m.remove());
    markerObjs.current = markers.map((mk) => {
      const el = document.createElement("div");
      el.style.cssText = `width:16px;height:16px;border-radius:9999px;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);background:${MARKER_COLOR[mk.kind]};cursor:pointer`;
      return new maplibregl.Marker({ element: el })
        .setLngLat([mk.lng, mk.lat])
        .setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setText(mk.label))
        .addTo(map);
    });
  }, [markers, ready]);

  return <div ref={ref} className={className} style={{ width: "100%", height: "100%" }} />;
}
