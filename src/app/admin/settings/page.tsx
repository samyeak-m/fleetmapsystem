"use client";
import * as React from "react";
import { toast } from "sonner";
import type { PlatformSettings } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings, useUpdateSettings } from "@/lib/api/hooks";

type Errors = Partial<Record<keyof PlatformSettings, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(s: PlatformSettings): Errors {
  const e: Errors = {};
  if (!s.companyName.trim()) e.companyName = "Enter the company name.";
  if (!EMAIL.test(s.supportEmail.trim()))
    e.supportEmail = "Enter a valid email address.";
  if (!/^\d{10}$/.test(s.supportPhone))
    e.supportPhone = "Phone must be exactly 10 digits.";
  if (
    !Number.isInteger(s.quotationValidityDays) ||
    s.quotationValidityDays < 1 ||
    s.quotationValidityDays > 30
  ) {
    e.quotationValidityDays = "Enter a whole number from 1 to 30.";
  }
  if (
    !Number.isInteger(s.roadReportExpiryDays) ||
    s.roadReportExpiryDays < 1 ||
    s.roadReportExpiryDays > 90
  ) {
    e.roadReportExpiryDays = "Enter a whole number from 1 to 90.";
  }
  return e;
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-6 border-b border-border py-8 first:pt-0 last:border-0 lg:grid-cols-[18rem_1fr]">
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-5 rounded-xl border border-border bg-card p-5 shadow-xs sm:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  wide,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={wide ? "grid gap-1.5 sm:col-span-2" : "grid gap-1.5"}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error || hint ? (
        <p
          id={`${id}-msg`}
          className={
            error ? "text-xs text-destructive" : "text-xs text-muted-foreground"
          }
        >
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}

function Toggle({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 sm:col-span-2">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function SettingsForm({ initial }: { initial: PlatformSettings }) {
  const save = useUpdateSettings();
  const [form, setForm] = React.useState(initial);
  const [errors, setErrors] = React.useState<Errors>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const set = <K extends keyof PlatformSettings>(
    key: K,
    value: PlatformSettings[K],
  ) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const text = (key: "companyName" | "supportEmail" | "supportPhone") => ({
    id: key,
    value: form[key],
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `${key}-msg` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      set(key, e.target.value),
  });

  const days = (
    key: "quotationValidityDays" | "roadReportExpiryDays",
    max: number,
  ) => ({
    id: key,
    type: "number",
    inputMode: "numeric" as const,
    min: 1,
    max,
    value: Number.isNaN(form[key]) ? "" : form[key],
    "aria-invalid": !!errors[key],
    "aria-describedby": `${key}-msg`,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      set(key, e.target.value === "" ? NaN : Number(e.target.value)),
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (save.isPending) return;
    const found = validate(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    try {
      await save.mutateAsync({
        ...form,
        companyName: form.companyName.trim(),
        supportEmail: form.supportEmail.trim(),
      });
      toast.success("Settings saved");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Couldn't save settings. Try again.",
      );
    }
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <div>
        <Section
          title="Company"
          description="Shown on quotations, invoices and buyer emails."
        >
          <Field
            id="companyName"
            label="Company name"
            error={errors.companyName}
            wide
          >
            <Input className="h-10" maxLength={80} {...text("companyName")} />
          </Field>
          <Field
            id="supportEmail"
            label="Support email"
            error={errors.supportEmail}
          >
            <Input
              className="h-10"
              type="email"
              maxLength={120}
              {...text("supportEmail")}
            />
          </Field>
          <Field
            id="supportPhone"
            label="Support phone"
            error={errors.supportPhone}
            hint="10 digits, no spaces."
          >
            <Input
              className="h-10"
              inputMode="numeric"
              maxLength={10}
              {...text("supportPhone")}
            />
          </Field>
        </Section>

        <Section
          title="Quotes and estimates"
          description="Defaults for new quotations and the delivery calculator."
        >
          <Field
            id="quotationValidityDays"
            label="Quotation valid for (days)"
            error={errors.quotationValidityDays}
            hint="1 to 30 days."
          >
            <Input className="h-10" {...days("quotationValidityDays", 30)} />
          </Field>
          <Field
            id="roadReportExpiryDays"
            label="Road reports expire after (days)"
            error={errors.roadReportExpiryDays}
            hint="Older reports are marked as historical."
          >
            <Input className="h-10" {...days("roadReportExpiryDays", 90)} />
          </Field>
          <Toggle
            id="returnTripDefault"
            label="Include the empty return trip by default"
            description="The delivery calculator starts with the return trip switched on."
            checked={form.returnTripDefault}
            onChange={(v) => set("returnTripDefault", v)}
          />
          <Toggle
            id="requireVerifiedVehicles"
            label="Only assign verified vehicles"
            description="Vehicles waiting for document checks can't be assigned to deliveries."
            checked={form.requireVerifiedVehicles}
            onChange={(v) => set("requireVerifiedVehicles", v)}
          />
        </Section>

        <Section
          title="Notifications"
          description="How buyers and suppliers hear about quotes and deliveries."
        >
          <Toggle
            id="notifyByEmail"
            label="Email"
            description="Quotation, dispatch and delivery updates by email."
            checked={form.notifyByEmail}
            onChange={(v) => set("notifyByEmail", v)}
          />
          <Toggle
            id="notifyBySms"
            label="SMS"
            description="Dispatch and delivery updates by text message."
            checked={form.notifyBySms}
            onChange={(v) => set("notifyBySms", v)}
          />
        </Section>
      </div>

      {dirty ? (
        <div className="sticky bottom-4 z-30 mt-2 rounded-xl border border-border bg-card/95 shadow-float backdrop-blur">
          <div className="flex items-center justify-end gap-3 px-5 py-3">
            <span className="mr-auto text-sm text-muted-foreground">
              You have unsaved changes.
            </span>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setForm(initial);
                setErrors({});
              }}
            >
              Discard
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      ) : null}
    </form>
  );
}

export default function AdminSettingsPage() {
  const { data } = useSettings();
  return (
    <div>
      <PageHeader
        title="Settings"
        description="Platform defaults for quotes, dispatch and notifications."
      />
      {data ? (
        <SettingsForm key={JSON.stringify(data)} initial={data} />
      ) : (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      )}
    </div>
  );
}
