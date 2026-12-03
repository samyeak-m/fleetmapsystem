import type { LatLng } from "@/types";

export interface DriverJob {
  id: string;
  product: string;
  pickup: { name: string; at: LatLng };
  dest: { name: string; at: LatLng };
  status: "in_transit" | "assigned";
}

export const JOBS: DriverJob[] = [
  {
    id: "ORD-2041",
    product: "OPC 53-grade cement, 200 bags",
    pickup: { name: "Himalaya Depot, Sano Thimi", at: { lat: 27.6766, lng: 85.3878 } },
    dest: { name: "Jhamsikhel, Lalitpur", at: { lat: 27.6795, lng: 85.3065 } },
    status: "in_transit",
  },
  {
    id: "ORD-2047",
    product: "Crushed stone 20 mm, 10 m³",
    pickup: { name: "Valley Aggregates, Chobhar", at: { lat: 27.6539, lng: 85.2903 } },
    dest: { name: "Koteshwor, Kathmandu", at: { lat: 27.678, lng: 85.349 } },
    status: "assigned",
  },
];
