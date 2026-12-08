"use client";
import * as React from "react";
import { Ban, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCreateRoadReport } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth/context";
import type { RoadConditionReport } from "@/types";
import { FormDialog, type Field, type Option } from "@/features/create/create-dialogs";
import { useCreateHaulOrder, useCreateInquiry, useCreateSegment, useCreateTransferPoint, useUpdateSegment, useNetwork, useReplyInquiry, useReportDelay } from "@/lib/api/haul-hooks";
import { INQUIRY_STATUS_LABEL, type Inquiry } from "@/lib/network/types";
import { CATEGORY_CODES, CATEGORY_SHORT_LABEL, CONDITION_LABEL, CONDITION_ORDER, PASSABILITY_LABEL, PRIORITY_LABEL, hazardLabel } from "@/lib/network/constants";
import type { Passability, RoadCondition, RoadSegment, VehicleCategoryCode } from "@/lib/network/types";

function useSiteOptions() {
  const { data } = useNetwork();
  const sites: Option[] = (data?.projects ?? [])
    .map((p) => ({ value: p.id, label: `${p.name} (${data?.customers.find((c) => c.id === p.customer_id)?.name ?? "No client"})` }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const factories: Option[] = (data?.factories ?? []).map((f) => ({ value: f.id, label: f.name }));
  const clientOf = (projectId: string) => data?.projects.find((p) => p.id === projectId)?.customer_id ?? "";
  return { sites, factories, clientOf };
}

const cargoField = (half = true): Field => ({
  name: "tonnes",
  label: "Cargo (tonnes)",
  type: "number",
  required: true,
  min: 0.1,
  max: 500,
  step: "0.1",
  half,
});

export function NewHaulOrderDialog() {
  const create = useCreateHaulOrder();
  const { sites, factories, clientOf } = useSiteOptions();
  return (
    <FormDialog
      title="New haulage order"
      description="The client is taken from the site. The route engine plans the trucks when you create the delivery."
      trigger={<Button><Plus className="size-4" />New order</Button>}
      submitLabel="Create order"
      successMessage="Order created."
      fields={[
        { name: "project", label: "Site", options: sites, required: true },
        { name: "factory", label: "Source factory", options: factories, required: true, half: true },
        { name: "material", label: "Material", required: true, placeholder: "For example cement (OPC 43 grade)", half: true },
        cargoField(),
        { name: "priority", label: "Priority", options: Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label })), required: true, defaultValue: "standard", half: true },
        { name: "due", label: "Needed by", type: "date", future: true },
        { name: "notes", label: "Notes" },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({
          customer_id: clientOf(v.project),
          project_id: v.project,
          factory_id: v.factory,
          material: v.material,
          weight_kg: Math.round(Number(v.tonnes) * 1000),
          priority: v.priority as "standard",
          expected_delivery_date: v.due || null,
          notes: v.notes || null,
        })
      }
    />
  );
}

export function NewInquiryDialog() {
  const create = useCreateInquiry();
  const { sites, factories, clientOf } = useSiteOptions();
  return (
    <FormDialog
      title="New inquiry"
      description="A client asking what a run would cost. The estimate comes from the route and pricing engines; nothing is booked."
      trigger={<Button><Plus className="size-4" />New inquiry</Button>}
      submitLabel="Log inquiry"
      successMessage="Inquiry logged with an engine estimate."
      fields={[
        { name: "project", label: "Site", options: sites, required: true },
        { name: "factory", label: "Source factory", options: factories, required: true, half: true },
        { name: "material", label: "Material", required: true, half: true },
        cargoField(),
        { name: "due", label: "Needed by", type: "date", future: true, half: true },
        { name: "notes", label: "Notes" },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({
          customer_id: clientOf(v.project),
          project_id: v.project,
          factory_id: v.factory,
          material: v.material,
          weight_kg: Math.round(Number(v.tonnes) * 1000),
          needed_by: v.due || null,
          notes: v.notes || null,
        })
      }
    />
  );
}

const NEXT: Record<Inquiry["status"], ("quoted" | "accepted" | "declined")[]> = {
  new: ["quoted", "declined"],
  quoted: ["accepted", "declined"],
  accepted: ["declined"],
  declined: [],
  converted: [],
};

export function ReplyInquiryDialog({ inquiry }: { inquiry: Inquiry }) {
  const reply = useReplyInquiry();
  const choices = NEXT[inquiry.status];
  if (!choices.length) return null;
  return (
    <FormDialog
      title={`Reply to ${inquiry.inquiry_number}`}
      description={`${inquiry.customer_name}, ${inquiry.material}.`}
      trigger={<Button size="sm" variant="outline">Reply</Button>}
      submitLabel="Save reply"
      successMessage="Inquiry updated."
      fields={[
        { name: "status", label: "Mark as", options: choices.map((c) => ({ value: c, label: INQUIRY_STATUS_LABEL[c] })), required: true, defaultValue: choices[0] },
        { name: "note", label: "Note to the client", defaultValue: inquiry.response_note ?? "" },
      ]}
      onSubmit={(v) => reply.mutateAsync({ id: inquiry.id, status: v.status as "quoted", response_note: v.note || null })}
    />
  );
}

export function ReportDelayDialog({ deliveryId }: { deliveryId: string }) {
  const report = useReportDelay();
  return (
    <FormDialog
      title="Report a delay"
      description="Adds the reason to the timeline and flags the order as delayed."
      trigger={<Button size="sm" variant="outline">Report delay</Button>}
      submitLabel="Report delay"
      successMessage="Delay reported."
      fields={[{ name: "note", label: "Reason", required: true, placeholder: "For example landslide cleared by evening" }]}
      onSubmit={(v) => report.mutateAsync({ delivery_id: deliveryId, note: v.note })}
    />
  );
}

export function AddRoadDialog() {
  const create = useCreateSegment();
  const { data } = useNetwork();
  const places: Option[] = (data?.locations ?? [])
    .map((l) => ({ value: l.id, label: l.district ? `${l.name}, ${l.district}` : l.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const num = (v: string) => (v ? Number(v) : null);
  return (
    <FormDialog
      title="Add road"
      description="Route planning can use it right away. It shows as a straight line until its real alignment is mapped."
      columns={3}
      trigger={<Button><Plus className="size-4" />Add road</Button>}
      submitLabel="Add road"
      successMessage="Road added to the network."
      fields={[
        { name: "name", label: "Road name", required: true, span: 2, placeholder: "For example Jiri to Shivalaya feeder road" },
        { name: "ref", label: "Highway number", half: true, placeholder: "For example H06" },
        { name: "from", label: "From", options: places, required: true, half: true, placeholder: "Choose a place", requiredMessage: "Choose where the road starts." },
        { name: "to", label: "To", options: places, required: true, half: true, placeholder: "Choose a place", requiredMessage: "Choose where the road ends." },
        { name: "km", label: "Length (km)", type: "number", required: true, min: 0.1, max: 1000, step: "any", half: true, hint: "Along the road, not the straight line." },
        { name: "condition", label: "Condition", options: CONDITION_ORDER.map((c) => ({ value: c, label: CONDITION_LABEL[c] })), required: true, defaultValue: "good", half: true },
        { name: "passability", label: "Traffic", options: Object.entries(PASSABILITY_LABEL).map(([value, label]) => ({ value, label })), required: true, defaultValue: "open", half: true },
        { name: "truck", label: "Largest truck", options: CATEGORY_CODES.map((c) => ({ value: c, label: CATEGORY_SHORT_LABEL[c] })), required: true, defaultValue: "T10", half: true },
        { name: "width", label: "Width (m)", type: "number", required: true, min: 2, max: 30, step: "any", half: true },
        { name: "gradient", label: "Steepest gradient (%)", type: "number", required: true, min: 0, max: 40, step: "any", half: true },
        { name: "bridge", label: "Bridge limit (t)", type: "number", min: 1, max: 200, step: "any", half: true, hint: "Leave empty if there is no bridge." },
        { name: "hazards", label: "Hazards", placeholder: "Separate with commas, for example rockfall, river crossing" },
        { name: "notes", label: "Survey notes" },
      ]}
      onSubmit={(v) =>
        create.mutateAsync({
          name: v.name,
          highway_ref: v.ref || null,
          from_location_id: v.from,
          to_location_id: v.to,
          distance_km: Number(v.km),
          road_condition: v.condition as RoadCondition,
          passability: v.passability as Passability,
          max_vehicle_category: v.truck as VehicleCategoryCode,
          road_width_m: Number(v.width),
          gradient_percent: Number(v.gradient),
          bridge_max_tonnes: num(v.bridge),
          hazards: splitHazards(v.hazards),
          surveyor_notes: v.notes || null,
        })
      }
    />
  );
}

const REPORTED_AS: Record<RoadCondition, RoadConditionReport["condition"]> = { good: "good", caution: "fair", difficult: "poor", blocked: "blocked" };

/** Every block and reopen also lands in the road report log, so the history is kept. */
function useFileReport() {
  const report = useCreateRoadReport();
  const { user } = useAuth();
  return (road: RoadSegment, condition: RoadCondition) =>
    report
      .mutateAsync({ roadName: road.name, condition: REPORTED_AS[condition], severity: condition === "blocked" ? "high" : "low", reporter: user?.name ?? "Operations desk" })
      .catch(() => toast.warning("The road is updated, but its report wasn't saved."));
}

const splitHazards = (v: string) => v.split(",").map((h) => h.trim()).filter(Boolean).map((h) => h[0].toUpperCase() + h.slice(1));

export function BlockRoadDialog({ road }: { road: RoadSegment }) {
  const update = useUpdateSegment();
  const fileReport = useFileReport();
  return (
    <FormDialog
      title="Block road"
      description={`Route planning stops using ${road.name} until it is reopened.`}
      trigger={<Button variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"><Ban className="size-4" />Block road</Button>}
      submitLabel="Block road"
      successMessage="Road blocked."
      fields={[{ name: "reason", label: "Reason", required: true, placeholder: "For example landslide at km 23", hint: "Added to the road's hazards and the report log." }]}
      onSubmit={async (v) => {
        await update.mutateAsync({
          id: road.id,
          road_condition: "blocked",
          passability: "blocked",
          hazards: [...road.hazards.map(hazardLabel), ...splitHazards(v.reason)],
        });
        await fileReport(road, "blocked");
      }}
    />
  );
}

export function ReopenRoadDialog({ road }: { road: RoadSegment }) {
  const update = useUpdateSegment();
  const fileReport = useFileReport();
  return (
    <FormDialog
      title="Reopen road"
      description={`Route planning can use ${road.name} again.`}
      trigger={<Button size="sm"><RotateCcw className="size-4" />Reopen road</Button>}
      submitLabel="Reopen road"
      successMessage="Road reopened."
      fields={[
        { name: "condition", label: "Condition now", options: CONDITION_ORDER.filter((c) => c !== "blocked").map((c) => ({ value: c, label: CONDITION_LABEL[c] })), required: true, half: true },
        { name: "passability", label: "Traffic", options: (["open", "restricted"] as const).map((p) => ({ value: p, label: PASSABILITY_LABEL[p] })), required: true, defaultValue: "open", half: true },
        { name: "hazards", label: "Hazards still on the road", defaultValue: road.hazards.map(hazardLabel).join(", "), hint: "Remove the ones that are cleared. Separate with commas." },
      ]}
      onSubmit={async (v) => {
        await update.mutateAsync({
          id: road.id,
          road_condition: v.condition as RoadCondition,
          passability: v.passability as Passability,
          hazards: splitHazards(v.hazards),
        });
        await fileReport(road, v.condition as RoadCondition);
      }}
    />
  );
}

export function AddYardDialog() {
  const create = useCreateTransferPoint();
  const { data } = useNetwork();
  const taken = new Set((data?.transfer_points ?? []).map((t) => t.location_id));
  const places: Option[] = (data?.locations ?? [])
    .filter((l) => !taken.has(l.id))
    .map((l) => ({ value: l.id, label: l.district ? `${l.name}, ${l.district}` : l.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const sizes = CATEGORY_CODES.map((c) => ({ value: c, label: CATEGORY_SHORT_LABEL[c] }));
  return (
    <FormDialog
      title="Add transfer yard"
      description="Route planning can change trucks here right away."
      trigger={<Button><Plus className="size-4" />Add yard</Button>}
      submitLabel="Add yard"
      successMessage="Transfer yard added."
      fields={[
        { name: "name", label: "Yard name", required: true, placeholder: "For example Lamosangu Cargo Yard" },
        { name: "place", label: "Place", options: places, required: true, placeholder: "Choose a place", requiredMessage: "Choose where the yard is.", hint: "Places that already have a yard are not listed." },
        { name: "largest", label: "Largest truck it takes", options: sizes, required: true, defaultValue: "T18", half: true },
        { name: "smallest", label: "Smallest truck it handles", options: sizes, required: true, defaultValue: "T6", half: true },
        { name: "crane", label: "Crane on site", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No, hand or forklift" }], required: true, defaultValue: "no", half: true },
        { name: "area", label: "Yard area (m²)", type: "number", min: 50, max: 1_000_000, step: "any", half: true },
        { name: "hours", label: "Hours", placeholder: "For example 07:00 - 18:00", half: true },
        { name: "notes", label: "Notes", placeholder: "Access, permits or handling limits", half: true },
      ]}
      onSubmit={(v) => {
        const from = CATEGORY_CODES.indexOf(v.largest as VehicleCategoryCode);
        const to = CATEGORY_CODES.indexOf(v.smallest as VehicleCategoryCode);
        if (from >= to) return Promise.reject(new Error("The largest truck must be bigger than the smallest one."));
        return create.mutateAsync({
          name: v.name,
          location_id: v.place,
          supported_categories: CATEGORY_CODES.slice(from, to + 1),
          has_crane: v.crane === "yes",
          yard_area_sqm: v.area ? Number(v.area) : null,
          operating_hours: v.hours || null,
          notes: v.notes || null,
        });
      }}
    />
  );
}
