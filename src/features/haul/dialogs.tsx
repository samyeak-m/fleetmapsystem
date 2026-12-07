"use client";
import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormDialog, type Field, type Option } from "@/features/create/create-dialogs";
import { useCreateHaulOrder, useCreateInquiry, useNetwork, useReplyInquiry, useReportDelay } from "@/lib/api/haul-hooks";
import { INQUIRY_STATUS_LABEL, type Inquiry } from "@/lib/network/types";
import { PRIORITY_LABEL } from "@/lib/network/constants";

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
