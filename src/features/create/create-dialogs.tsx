"use client";
import * as React from "react";
import { toast } from "sonner";
import { Gauge, Plus } from "lucide-react";
import type { Order, Product, ProductKind, Vehicle, VehicleAvailability, RateType, RoadConditionReport, Role, Unit, VehicleType } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  useCategories,
  useCreateAssignment,
  useCreateDriver,
  useDrivers,
  useUpdateAvailability,
  useSendQuotation,
  useUpdateStock,
  useCreateCategory,
  useCreateEnquiry,
  useCreateRate,
  useCreateSupplier,
  useCreateProduct,
  useCreateRoadReport,
  useCreateUser,
  useCreateVehicle,
  useCreateWarehouse,
  useOrders,
  useProducts,
  useSettings,
  useVehicles,
  useWarehouses,
} from "@/lib/api/hooks";
import { ROLE_LABEL, useAuth } from "@/lib/auth/context";
import { PriceNotice } from "@/components/logistics/price-notice";
import { formatNumber, sentenceFromSnake, unitLabel } from "@/lib/formatting";
import { cn } from "@/lib/utils";

export type Option = { value: string; label: string };

export interface Field {
  name: string;
  label: string;
  type?: "text" | "email" | "number" | "tel" | "date";
  pattern?: RegExp;
  patternMessage?: string;
  /** Date fields: the earliest allowed day is today. */
  future?: boolean;
  options?: Option[];
  required?: boolean;
  requiredMessage?: string;
  min?: number;
  max?: number;
  step?: string;
  placeholder?: string;
  hint?: string;
  half?: boolean;
  /** Three-column forms only: how many columns the field spans. Defaults to 1 when half, else the full row. */
  span?: 1 | 2;
  defaultValue?: string;
}

export type Values = Record<string, string>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const today = () => new Date().toLocaleDateString("en-CA");

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function check(f: Field, raw: string): string | null {
  const v = raw.trim();
  if (!v) return f.required ? (f.requiredMessage ?? `${f.options ? "Choose" : "Enter"} ${lower(f.label)}.`) : null;
  if (f.type === "email" && !EMAIL.test(v)) return "Enter a valid email address.";
  if (f.pattern && !f.pattern.test(v)) return f.patternMessage ?? `Check the ${lower(f.label)}.`;
  if (f.type === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return `Enter ${lower(f.label)}.`;
    if (f.future && v < today()) return `${f.label} can't be in the past.`;
  }
  if (f.type === "number") {
    const n = Number(v);
    if (!Number.isFinite(n)) return `${f.label} must be a number.`;
    if (f.min != null && n < f.min) return `${f.label} must be at least ${f.min.toLocaleString("en-IN")}.`;
    if (f.max != null && n > f.max) return `${f.label} must be ${f.max.toLocaleString("en-IN")} or less.`;
  }
  return null;
}

export function FormDialog({
  title,
  description,
  trigger,
  fields,
  submitLabel,
  successMessage,
  onSubmit,
  notice,
  columns = 2,
}: {
  title: string;
  description: string;
  trigger: React.ReactNode;
  fields: Field[];
  submitLabel: string;
  successMessage: string;
  onSubmit: (v: Values) => Promise<unknown>;
  notice?: React.ReactNode;
  columns?: 2 | 3;
}) {
  const [open, setOpen] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState(false);
  const clear = (name: string) =>
    setErrors((e) => {
      const next = { ...e };
      delete next[name];
      return next;
    });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const values: Values = Object.fromEntries(fields.map((f) => [f.name, String(data.get(f.name) ?? "").trim()]));
    const found: Record<string, string> = {};
    for (const f of fields) {
      const msg = check(f, values[f.name]);
      if (msg) found[f.name] = msg;
    }
    setErrors(found);
    const first = fields.find((f) => found[f.name]);
    if (first) {
      form.querySelector<HTMLElement>(`#f-${first.name}`)?.focus();
      return;
    }
    setPending(true);
    try {
      await onSubmit(values);
      toast.success(successMessage);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setErrors({});
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={columns === 3 ? "max-w-[calc(100%-2rem)] sm:max-w-3xl" : undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className={cn("grid gap-x-4 gap-y-4", columns === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2")}>
          {fields.map((f) => {
            const err = errors[f.name];
            return (
              <div
                key={f.name}
                className={cn(
                  "grid content-start gap-1.5",
                  columns === 3
                    ? (f.span ?? (f.half ? 1 : 3)) === 1 ? "sm:col-span-1" : f.span === 2 ? "sm:col-span-2" : "col-span-full"
                    : f.half ? "col-span-2 sm:col-span-1" : "col-span-2",
                )}
              >
                <Label htmlFor={`f-${f.name}`}>
                  {f.label}
                  {f.required ? null : <span className="font-normal text-muted-foreground">(optional)</span>}
                </Label>
                {f.options ? (
                  <Select
                    name={f.name}
                    defaultValue={f.defaultValue}
                    onValueChange={() => clear(f.name)}
                  >
                    <SelectTrigger id={`f-${f.name}`} aria-invalid={!!err} className="h-10 w-full">
                      <SelectValue placeholder={f.placeholder ?? `Choose ${f.label.toLowerCase()}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {f.options.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id={`f-${f.name}`}
                    name={f.name}
                    type={f.type ?? "text"}
                    inputMode={f.type === "number" ? "decimal" : f.type === "tel" ? "numeric" : undefined}
                    step={f.step}
                    min={f.type === "date" && f.future ? today() : f.min}
                    max={f.max}
                    defaultValue={f.defaultValue}
                    placeholder={f.placeholder}
                    aria-invalid={!!err}
                    aria-describedby={err || f.hint ? `h-${f.name}` : undefined}
                    className="h-10"
                    onInput={() => err && clear(f.name)}
                  />
                )}
                {err || f.hint ? (
                  <p id={`h-${f.name}`} className={cn("text-xs", err ? "text-destructive" : "text-muted-foreground")}>
                    {err ?? f.hint}
                  </p>
                ) : null}
              </div>
            );
          })}
          {notice ? <div className="col-span-full">{notice}</div> : null}
          <DialogFooter className="col-span-full mt-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">Cancel</Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export const opts = <T extends string>(values: readonly T[], label: (v: T) => string = sentenceFromSnake): Option[] =>
  values.map((v) => ({ value: v, label: label(v) }));

const UNITS: Unit[] = ["bag", "kg", "tonne", "m3", "piece", "trip", "hour", "day", "month"];
const VEHICLE_TYPES: VehicleType[] = [
  "three_wheeler", "pickup", "mini_truck", "light_truck", "medium_truck", "heavy_truck",
  "tipper", "tractor", "trailer", "crane_truck", "machinery_carrier",
];
const CONDITIONS: RoadConditionReport["condition"][] = [
  "good", "fair", "poor", "very_poor", "damaged", "flooded", "landslide",
  "under_construction", "temporarily_closed", "blocked",
];
const DISTRICTS = ["Kathmandu", "Lalitpur", "Bhaktapur", "Kavrepalanchok", "Nuwakot", "Dhading"];
const ROLES: Role[] = ["buyer", "supplier", "transport", "dispatcher", "driver", "admin"];

function AddButton({ label, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button {...props}>
      <Plus className="size-4" /> {label}
    </Button>
  );
}

export function AddProductDialog({ variant }: { variant?: "outline" }) {
  const { data: categories } = useCategories();
  const { data: warehouses } = useWarehouses();
  const create = useCreateProduct();
  return (
    <FormDialog
      title="Add product"
      description="Buyers see it in the marketplace as soon as it's saved."
      trigger={<AddButton label="Add product" variant={variant} />}
      submitLabel="Save product"
      successMessage="Product added"
      fields={[
        { name: "name", label: "Product name", required: true, placeholder: "e.g. OPC 53-grade cement" },
        { name: "categoryId", label: "Category", required: true, half: true, options: (categories ?? []).map((c) => ({ value: c.id, label: c.name })) },
        { name: "warehouseId", label: "Warehouse", required: true, half: true, options: (warehouses ?? []).map((w) => ({ value: w.id, label: w.name })) },
        { name: "price", label: "Price (NPR)", type: "number", min: 0, step: "any", half: true, hint: "Leave empty for price on request." },
        { name: "unit", label: "Unit", required: true, half: true, options: opts(UNITS, unitLabel), defaultValue: "bag" },
        { name: "minOrderQty", label: "Minimum order", type: "number", required: true, min: 1, half: true, defaultValue: "1" },
        {
          name: "availability", label: "Availability", required: true, half: true, defaultValue: "in_stock",
          options: opts(["in_stock", "low_stock", "made_to_order", "out_of_stock"] as const),
        },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({
          name: v.name,
          categoryId: v.categoryId,
          warehouseId: v.warehouseId,
          price: v.price ? Number(v.price) : null,
          unit: v.unit as Unit,
          minOrderQty: Number(v.minOrderQty),
          availability: v.availability as "in_stock",
        })
      }
    />
  );
}

export function AddWarehouseDialog({ variant }: { variant?: "outline" }) {
  const create = useCreateWarehouse();
  return (
    <FormDialog
      title="Add warehouse"
      description="Pickup point used for delivery estimates. Coordinates must be inside the Kathmandu valley."
      trigger={<AddButton label="Add warehouse" variant={variant} />}
      submitLabel="Save warehouse"
      successMessage="Warehouse added"
      fields={[
        { name: "name", label: "Warehouse name", required: true, placeholder: "e.g. Main yard, Balkhu" },
        { name: "district", label: "District", required: true, options: opts(DISTRICTS, (d) => d) },
        { name: "lat", label: "Latitude", type: "number", required: true, min: 27.5, max: 27.85, step: "any", half: true, placeholder: "27.7172" },
        { name: "lng", label: "Longitude", type: "number", required: true, min: 85.15, max: 85.6, step: "any", half: true, placeholder: "85.3240" },
      ]}
      onSubmit={(v) => create.mutateAsync({ name: v.name, district: v.district, lat: Number(v.lat), lng: Number(v.lng) })}
    />
  );
}

export function AddVehicleDialog({ variant }: { variant?: "outline" }) {
  const create = useCreateVehicle();
  return (
    <FormDialog
      title="Add vehicle"
      description="New vehicles stay unverified until documents are checked. Missing dimensions show as unknown."
      trigger={<AddButton label="Add vehicle" variant={variant} />}
      submitLabel="Save vehicle"
      successMessage="Vehicle added"
      fields={[
        { name: "registration", label: "Registration", required: true, half: true, placeholder: "BA 2 KHA 1234" },
        { name: "type", label: "Type", required: true, half: true, options: opts(VEHICLE_TYPES) },
        { name: "make", label: "Make", required: true, half: true, placeholder: "Tata" },
        { name: "model", label: "Model", required: true, half: true, placeholder: "407" },
        { name: "maxPayloadKg", label: "Payload (kg)", type: "number", required: true, min: 1, max: 60000, half: true },
        { name: "providerName", label: "Provider", required: true, half: true, defaultValue: "Valley Movers" },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({
          registration: v.registration,
          type: v.type as VehicleType,
          make: v.make,
          model: v.model,
          providerName: v.providerName,
          maxPayloadKg: Number(v.maxPayloadKg),
        })
      }
    />
  );
}

export function AddUserDialog({ variant }: { variant?: "outline" }) {
  const create = useCreateUser();
  return (
    <FormDialog
      title="Add user"
      description="The person gets an invite to set their own password."
      trigger={<AddButton label="Add user" variant={variant} />}
      submitLabel="Add user"
      successMessage="User added"
      fields={[
        { name: "name", label: "Name", required: true, placeholder: "Full name or company" },
        { name: "email", label: "Email", type: "email", required: true, placeholder: "name@company.np" },
        { name: "role", label: "Role", required: true, options: opts(ROLES, (r) => ROLE_LABEL[r]) },
      ]}
      onSubmit={(v) => create.mutateAsync({ name: v.name, email: v.email, role: v.role as Role })}
    />
  );
}

export function ReportRoadDialog({ reporter, variant }: { reporter: string; variant?: "outline" }) {
  const create = useCreateRoadReport();
  return (
    <FormDialog
      title="Report road condition"
      description="Reports start unverified. Routes near them are flagged for review, never treated as clear."
      trigger={<AddButton label="Report road" variant={variant} />}
      submitLabel="Send report"
      successMessage="Road report sent"
      fields={[
        { name: "roadName", label: "Road or section", required: true, placeholder: "e.g. Balaju bypass near Machhapokhari" },
        { name: "condition", label: "Condition", required: true, half: true, options: opts(CONDITIONS) },
        { name: "severity", label: "Severity", required: true, half: true, options: opts(["low", "medium", "high"] as const) },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({
          roadName: v.roadName,
          condition: v.condition as RoadConditionReport["condition"],
          severity: v.severity as RoadConditionReport["severity"],
          reporter,
        })
      }
    />
  );
}

const NOT_ORDERED: Order["status"][] = ["draft", "cancelled", "rejected"];

export function NewEnquiryDialog({ variant }: { variant?: "outline" }) {
  const { data } = useProducts({ perPage: 100 });
  const create = useCreateEnquiry();
  const { user } = useAuth();
  const { data: orders } = useOrders();
  const repeat = !!orders?.some((o) => o.buyerId === user?.id && !NOT_ORDERED.includes(o.status));
  return (
    <FormDialog
      notice={<PriceNotice repeat={repeat} />}
      title="New enquiry"
      description="The supplier replies with a quotation. Nothing is charged until you accept one."
      trigger={<AddButton label="New enquiry" variant={variant} />}
      submitLabel="Send enquiry"
      successMessage="Enquiry sent"
      fields={[
        {
          name: "productId", label: "Product", required: true,
          options: (data?.items ?? []).map((p) => ({ value: p.id, label: `${p.name}, min. ${p.minOrderQty} ${unitLabel(p.unit)}` })),
        },
        { name: "quantity", label: "Quantity", type: "number", required: true, min: 1, half: true },
        { name: "destinationDistrict", label: "Deliver to", required: true, half: true, options: opts(DISTRICTS, (d) => d) },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({ productId: v.productId, quantity: Number(v.quantity), destinationDistrict: v.destinationDistrict })
      }
    />
  );
}

export function AddCategoryDialog({ variant }: { variant?: "outline" }) {
  const create = useCreateCategory();
  return (
    <FormDialog
      title="Add category"
      description="Categories group products in the marketplace and on the home page."
      trigger={<AddButton label="Add category" variant={variant} />}
      submitLabel="Save category"
      successMessage="Category added"
      fields={[
        { name: "name", label: "Category name", required: true, placeholder: "e.g. Plumbing & sanitary" },
        { name: "kind", label: "Kind", required: true, options: opts(["material", "machinery"] as const) },
      ]}
      onSubmit={(v) => create.mutateAsync({ name: v.name, kind: v.kind as ProductKind })}
    />
  );
}

export function AddSupplierDialog({ variant }: { variant?: "outline" }) {
  const create = useCreateSupplier();
  return (
    <FormDialog
      title="Add supplier"
      description="New suppliers start unverified until their registration documents are checked."
      trigger={<AddButton label="Add supplier" variant={variant} />}
      submitLabel="Save supplier"
      successMessage="Supplier added"
      fields={[
        { name: "name", label: "Supplier name", required: true, placeholder: "Registered business name" },
        { name: "district", label: "District", required: true, options: opts(DISTRICTS, (d) => d) },
        { name: "about", label: "About", placeholder: "What they sell and where they deliver" },
      ]}
      onSubmit={(v) => create.mutateAsync({ name: v.name, district: v.district, about: v.about || null })}
    />
  );
}

const RATE_TYPES: RateType[] = [
  "fuel", "driver_wage", "helper_wage", "vehicle_rate", "toll", "permit", "loading", "unloading", "waiting", "overhead", "margin",
];
const RATE_UNITS = ["per litre", "per trip", "per km", "per hour", "per day", "fraction of subtotal"];

export function AddRateDialog({ variant }: { variant?: "outline" }) {
  const create = useCreateRate();
  return (
    <FormDialog
      title="Add rate version"
      description="The new version replaces the active rate of the same type for new estimates. Sent quotations keep their original rates."
      trigger={<AddButton label="Add rate" variant={variant} />}
      submitLabel="Publish rate"
      successMessage="Rate published"
      fields={[
        { name: "type", label: "Rate type", required: true, half: true, options: opts(RATE_TYPES) },
        { name: "label", label: "Label", required: true, half: true, placeholder: "e.g. Diesel" },
        { name: "amount", label: "Amount", type: "number", required: true, min: 0, step: "any", half: true, hint: "For a share of subtotal, enter a percentage." },
        { name: "unit", label: "Unit", required: true, half: true, options: opts(RATE_UNITS, (u) => sentenceFromSnake(u)) },
        { name: "source", label: "Source", required: true, placeholder: "e.g. NOC price notice" },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({
          type: v.type as RateType,
          label: v.label,
          amount: v.unit.includes("fraction") ? Number(v.amount) / 100 : Number(v.amount),
          unit: v.unit,
          source: v.source,
        })
      }
    />
  );
}

const DISPATCHABLE = ["confirmed", "awaiting_dispatch"];

export function AssignVehicleDialog({ order, variant }: { order?: Order; variant?: "outline" }) {
  const { data: orders } = useOrders();
  const { data: vehicles } = useVehicles();
  const { data: drivers } = useDrivers();
  const crew = (drivers ?? []).filter((d) => d.status === "on_duty" && d.licenceExpiry >= today());
  const { data: settings } = useSettings();
  const create = useCreateAssignment();
  const ready = order ? [order] : (orders ?? []).filter((o) => DISPATCHABLE.includes(o.status));
  const fleet = (vehicles ?? []).filter(
    (v) => v.availability === "available" && (!settings?.requireVerifiedVehicles || v.verified),
  );
  return (
    <FormDialog
      title={order ? `Assign a vehicle to ${order.code}` : "Assign vehicle"}
      description="Only available vehicles are listed. Run a suitability check first for hill roads or heavy loads."
      trigger={
        order ? (
          <Button size="sm" variant="outline">Assign</Button>
        ) : (
          <AddButton label="Assign vehicle" variant={variant} />
        )
      }
      submitLabel="Assign vehicle"
      successMessage="Vehicle assigned"
      fields={[
        {
          name: "orderId", label: "Order", required: true, defaultValue: order?.id,
          options: ready.map((o) => ({ value: o.id, label: `${o.code}, ${o.productName}, ${o.destinationDistrict}` })),
        },
        {
          name: "vehicleId", label: "Vehicle", required: true,
          options: fleet.map((v) => ({ value: v.id, label: `${v.registration}, ${v.typeLabel.toLowerCase()}, ${formatNumber(v.maxPayloadKg)} kg` })),
          hint: fleet.length ? undefined : "No vehicles are available right now.",
        },
        {
          name: "driverId", label: "Driver",
          options: crew.map((d) => ({ value: d.id, label: d.name })),
          hint: crew.length ? "Only on-duty drivers with a valid licence are listed." : "No drivers are on duty right now.",
        },
      ]}
      onSubmit={(v) => create.mutateAsync({ orderId: v.orderId, vehicleId: v.vehicleId, driverId: v.driverId || null })}
    />
  );
}

export function AddDriverDialog({ variant }: { variant?: "outline" }) {
  const create = useCreateDriver();
  return (
    <FormDialog
      title="Add driver"
      description="New drivers start on duty and can be picked when a vehicle is assigned."
      trigger={<AddButton label="Add driver" variant={variant} />}
      submitLabel="Save driver"
      successMessage="Driver added"
      fields={[
        { name: "name", label: "Full name", required: true, placeholder: "As on the licence" },
        {
          name: "phone", label: "Phone", type: "tel", required: true, half: true, placeholder: "98XXXXXXXX",
          pattern: /^\d{10}$/, patternMessage: "Phone must be exactly 10 digits.",
        },
        {
          name: "licenceNumber", label: "Licence number", required: true, half: true, placeholder: "03-06-00412345",
          pattern: /^[A-Za-z0-9-]{6,20}$/, patternMessage: "Use 6 to 20 letters, numbers or hyphens.",
        },
        { name: "licenceExpiry", label: "Licence expiry", type: "date", required: true, future: true, half: true },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({ name: v.name, phone: v.phone, licenceNumber: v.licenceNumber, licenceExpiry: v.licenceExpiry })
      }
    />
  );
}

const SETTABLE: VehicleAvailability[] = ["available", "reserved", "under_maintenance", "inactive"];
const BUSY: VehicleAvailability[] = ["assigned", "on_delivery"];

export function UpdateAvailabilityDialog({ vehicle }: { vehicle?: Vehicle }) {
  const { data: vehicles } = useVehicles();
  const update = useUpdateAvailability();
  const free = vehicle ? [vehicle] : (vehicles ?? []).filter((v) => !BUSY.includes(v.availability));
  return (
    <FormDialog
      title={vehicle ? `Update ${vehicle.registration}` : "Update availability"}
      description="Vehicles on a job can't be changed here. They free up when the delivery finishes."
      trigger={
        vehicle ? (
          <Button size="sm" variant="outline">Change</Button>
        ) : (
          <Button>
            <Gauge className="size-4" /> Update availability
          </Button>
        )
      }
      submitLabel="Save"
      successMessage="Availability updated"
      fields={[
        {
          name: "vehicleId", label: "Vehicle", required: true, defaultValue: vehicle?.id,
          options: free.map((v) => ({ value: v.id, label: `${v.registration}, ${v.typeLabel.toLowerCase()}` })),
        },
        {
          name: "availability", label: "Availability", required: true, defaultValue: vehicle?.availability,
          options: opts(SETTABLE),
        },
      ]}
      onSubmit={(v) => update.mutateAsync({ vehicleId: v.vehicleId, availability: v.availability as VehicleAvailability })}
    />
  );
}

export function SendQuotationDialog({ order }: { order: Order }) {
  const { data: settings } = useSettings();
  const { data: catalogue } = useProducts({ perPage: 100 });
  const send = useSendQuotation();
  const listed = catalogue?.items.find((p) => p.name === order.productName && p.supplierName === order.supplierName);
  const unit = unitLabel(order.unit);
  return (
    <FormDialog
      title={`Quote ${order.code}`}
      description={`${order.productName}, ${formatNumber(order.quantity)} ${unit} to ${order.destinationDistrict}. The buyer can accept until the quotation expires.`}
      trigger={<Button size="sm">Send quotation</Button>}
      submitLabel="Send quotation"
      successMessage="Quotation sent"
      fields={[
        {
          name: "unitPrice", label: `Price per ${unit} (NPR)`, type: "number", required: true, min: 0.01, max: 10_000_000, step: "any", half: true,
          hint: listed?.price != null ? `Catalogue price is NPR ${formatNumber(listed.price)}.` : undefined,
        },
        {
          name: "validDays", label: "Valid for (days)", type: "number", required: true, min: 1, max: 30, step: "1", half: true,
          defaultValue: String(settings?.quotationValidityDays ?? 7),
        },
      ]}
      onSubmit={(v) => send.mutateAsync({ orderId: order.id, unitPrice: Number(v.unitPrice), validDays: Number(v.validDays) })}
    />
  );
}

const STOCK_LEVELS: Product["availability"][] = ["in_stock", "low_stock", "made_to_order", "out_of_stock"];

export function UpdateStockDialog({ product }: { product: Product }) {
  const update = useUpdateStock();
  return (
    <FormDialog
      title={`Update ${product.name}`}
      description="Buyers see the new stock level in the marketplace straight away."
      trigger={<Button size="sm" variant="outline">Update</Button>}
      submitLabel="Save"
      successMessage="Stock updated"
      fields={[{ name: "availability", label: "Stock level", required: true, defaultValue: product.availability, options: opts(STOCK_LEVELS) }]}
      onSubmit={(v) => update.mutateAsync({ productId: product.id, availability: v.availability as Product["availability"] })}
    />
  );
}
