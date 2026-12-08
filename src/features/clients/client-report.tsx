"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookUser, CalendarDays, Mail, MapPin, Phone } from "lucide-react";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/misc";
import { Kpi, KpiStrip } from "@/components/common/kpi";
import { TableCard } from "@/components/common/table-card";
import { HaulBadge } from "@/features/haul/parts";
import { useClientBook, useHaulDeliveries, useHaulOrders, useInquiries } from "@/lib/api/haul-hooks";
import { formatDate, formatDateTime, formatNPR, formatNumber } from "@/lib/formatting";
import { DELIVERY_STATUS_LABEL, ORDER_STATUS_LABEL, PRIORITY_LABEL } from "@/lib/network/constants";
import { INQUIRY_STATUS_LABEL } from "@/lib/network/types";
import { cn } from "@/lib/utils";

const t = (kg: number) => `${formatNumber(kg / 1000, kg % 1000 ? 1 : 0)} t`;
const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;
const ROW = "[&>td]:h-auto [&>td]:py-3 [&>td]:align-top [&>td]:whitespace-normal";

export function ClientReport({ id }: { id: string }) {
  const href = useWorkspaceHref();
  const book = useClientBook();
  const { data: allOrders } = useHaulOrders();
  const { data: allDeliveries } = useHaulDeliveries();
  const { data: allInquiries } = useInquiries();
  const row = book.data?.find((r) => r.customer.id === id);

  const back = (
    <Link href={href("/dispatcher/clients")} className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
      <ArrowLeft className="size-4" />
      Client book
    </Link>
  );

  if (book.isLoading) return <Skeleton className="h-[560px] rounded-xl" />;
  if (!row) {
    return (
      <div className="space-y-4">
        {back}
        <EmptyState icon={<BookUser />} title="Client not found" description="This client is not in the book." />
      </div>
    );
  }

  const c = row.customer;
  const orders = (allOrders ?? []).filter((o) => o.customer_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const orderIds = new Set(orders.map((o) => o.id));
  const deliveries = (allDeliveries ?? []).filter((d) => orderIds.has(d.order_id));
  const inquiries = (allInquiries ?? []).filter((i) => i.customer_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const markers: MapMarker[] = row.projects.map((p) => ({ id: p.id, lat: p.latitude, lng: p.longitude, label: p.name, kind: "destination" }));
  const shipment = (deliveryId: string) => href(`/dispatcher/shipments?d=${deliveryId}`);

  return (
    <div className="space-y-5">
      {back}

      <section className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold sm:text-2xl">{c.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{c.contact_person ?? "No contact on file"}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {c.phone ? (
            <a href={`tel:${c.phone.replace(/\s+/g, "")}`} className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 shadow-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
              <Phone className="size-4 text-muted-foreground" />
              {c.phone}
            </a>
          ) : null}
          {c.email ? (
            <a href={`mailto:${c.email}`} className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 shadow-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
              <Mail className="size-4 text-muted-foreground" />
              {c.email}
            </a>
          ) : null}
          <span className="inline-flex h-9 items-center gap-2 px-1 text-muted-foreground">
            <CalendarDays className="size-4" />
            Client since {formatDate(c.created_at)}
          </span>
        </div>
      </section>

      {c.address || c.notes ? (
        <p className="text-sm text-muted-foreground">{[c.address, c.notes].filter(Boolean).join(". ")}</p>
      ) : null}

      <KpiStrip>
        <Kpi label="Billed" value={formatNPR(row.billed_npr)} note={`For ${plural(row.delivery_count, "delivery", "deliveries")}`} />
        <Kpi label="Tonnes ordered" value={`${formatNumber(row.tonnes_ordered, row.tonnes_ordered % 1 ? 1 : 0)} t`} note={`${plural(row.order_count, "order")}, ${formatNumber(row.open_order_count)} open`} />
        <Kpi label="In transit" value={`${formatNumber(row.tonnes_in_transit, row.tonnes_in_transit % 1 ? 1 : 0)} t`} note={row.active_delivery_count ? `${plural(row.active_delivery_count, "delivery", "deliveries")} moving` : "Nothing moving"} />
        <Kpi label="Open inquiries" value={formatNumber(row.open_inquiry_count)} note={row.open_inquiry_count ? "Waiting on a reply or decision" : "All answered"} tone={row.open_inquiry_count ? "warning" : undefined} />
      </KpiStrip>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-4">
          <TableCard title="Deliveries" count={deliveries.length}>
            {deliveries.length ? (
              <Table className="min-w-[44rem] table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[30%]">Delivery</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead className="w-44">Status</TableHead>
                    <TableHead className="w-36 text-right">Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deliveries.map((d) => (
                    <TableRow key={d.id} className={ROW}>
                      <TableCell>
                        <Link href={shipment(d.id)} className="font-mono text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                          {d.delivery_number}
                        </Link>
                        <span className="block text-xs text-muted-foreground">
                          Order {d.order_number}, {t(d.total_weight_kg)}
                        </span>
                        <span className="block text-xs text-muted-foreground">{d.project_name}</span>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${d.progress_percent}%` }} />
                          </span>
                          <span className="w-10 text-right text-xs tabular-nums">{d.progress_percent}%</span>
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {plural(d.legs.length, "truck leg")}
                          {d.estimated_arrival ? `, due ${formatDateTime(d.estimated_arrival)}` : ""}
                        </span>
                      </TableCell>
                      <TableCell>
                        <HaulBadge status={d.status} label={DELIVERY_STATUS_LABEL} />
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {formatNPR(d.quoted_price_npr ?? d.estimated_cost_npr)}
                        {d.quoted_price_npr == null && d.estimated_cost_npr != null ? <span className="block font-sans text-xs font-normal text-muted-foreground">Estimate</span> : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="px-5 py-6 text-sm text-muted-foreground">No deliveries yet. Create one from a haulage order.</p>
            )}
          </TableCard>

          <TableCard title="Orders" count={orders.length}>
            {orders.length ? (
              <Table className="min-w-[44rem] table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[30%]">Order</TableHead>
                    <TableHead>Lane and load</TableHead>
                    <TableHead className="w-44">Status</TableHead>
                    <TableHead className="w-36 text-right">Delivery</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => (
                    <TableRow key={o.id} className={ROW}>
                      <TableCell>
                        <span className="block font-mono text-sm font-medium">{o.order_number}</span>
                        <span className="block text-xs text-muted-foreground">Placed {formatDate(o.created_at)}</span>
                        {o.priority !== "standard" ? (
                          <span className={cn("mt-1 inline-block rounded px-1.5 py-px text-xs font-medium", o.priority === "critical" ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-warning")}>
                            {PRIORITY_LABEL[o.priority]} priority
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-sm">
                        {o.factory_name}
                        <ArrowRight aria-label="to" className="mx-1 inline size-3.5 align-[-2px] text-muted-foreground" />
                        <span className="text-muted-foreground">{o.project_name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {t(o.total_weight_kg)}: {o.items.map((i) => i.material_name).join(", ")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <HaulBadge status={o.status} label={ORDER_STATUS_LABEL} />
                        <span className="mt-1.5 block text-xs text-muted-foreground">Needed by {formatDate(o.expected_delivery_date)}</span>
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {o.delivery_id ? (
                          <Link href={shipment(o.delivery_id)} className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                            View shipment
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">Not planned</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="px-5 py-6 text-sm text-muted-foreground">No orders yet.</p>
            )}
          </TableCard>

          <TableCard title="Inquiries" count={inquiries.length} action={<Link href={href("/dispatcher/inquiries")} className="text-sm font-medium text-primary hover:underline">All inquiries</Link>}>
            {inquiries.length ? (
              <Table className="min-w-[44rem] table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[30%]">Inquiry</TableHead>
                    <TableHead>Load</TableHead>
                    <TableHead className="w-44">Status</TableHead>
                    <TableHead className="w-36 text-right">Estimate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inquiries.map((i) => (
                    <TableRow key={i.id} className={ROW}>
                      <TableCell>
                        <span className="block font-mono text-sm font-medium">{i.inquiry_number}</span>
                        <span className="block text-xs text-muted-foreground">Received {formatDate(i.created_at)}</span>
                      </TableCell>
                      <TableCell className="text-sm">
                        {i.material}, {t(i.weight_kg)}
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {i.factory_name ?? "Unknown factory"} to {i.project_name ?? "no site given"}
                          {i.needed_by ? `, needed by ${formatDate(i.needed_by)}` : ""}
                        </span>
                      </TableCell>
                      <TableCell>
                        <HaulBadge status={i.status} label={INQUIRY_STATUS_LABEL} />
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {i.estimate?.feasible ? formatNPR(i.estimate.price_npr) : <span className="font-sans text-sm font-normal text-muted-foreground">{i.estimate ? "Not feasible" : "No estimate"}</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="px-5 py-6 text-sm text-muted-foreground">No inquiries from this client.</p>
            )}
          </TableCard>
        </div>

        <div className="xl:sticky xl:top-20">
        <TableCard title="Sites" count={row.projects.length}>
          {markers.length ? (
            <div className="h-64 border-b border-border">
              <MapCanvas
                markers={markers}
                fitMarkers
                center={markers.length === 1 ? { lat: markers[0].lat, lng: markers[0].lng } : undefined}
                zoom={markers.length === 1 ? 9 : undefined}
                className="size-full"
              />
            </div>
          ) : null}
          {row.projects.length ? (
            <ul className="divide-y divide-border">
              {row.projects.map((p) => (
                <li key={p.id} className="flex gap-2.5 px-5 py-3 text-sm">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block font-medium">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {[p.district, p.project_type].filter(Boolean).join(", ") || p.location_name}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-sm text-muted-foreground">No sites yet.</p>
          )}
        </TableCard>
        </div>
      </div>
    </div>
  );
}
