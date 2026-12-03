import type { Rate, RoadConditionReport, Vehicle } from "@/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AvailabilityBadge } from "@/components/common/status-badge";
import { Freshness, Unknown } from "@/components/common/misc";
import { formatNPR, formatNumber, formatDate, titleCaseFromSnake } from "@/lib/formatting";
import { BadgeCheck } from "lucide-react";

export function VehiclesTable({ vehicles }: { vehicles: Vehicle[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Registration</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Make / model</TableHead>
          <TableHead className="text-right">Payload</TableHead>
          <TableHead className="text-right">L/100km (loaded)</TableHead>
          <TableHead>Provider</TableHead>
          <TableHead>Availability</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {vehicles.map((v) => (
          <TableRow key={v.id}>
            <TableCell className="font-mono text-xs">
              <span className="inline-flex items-center gap-1">
                {v.registration}
                {v.verified ? <BadgeCheck className="size-3.5 text-success" /> : null}
              </span>
            </TableCell>
            <TableCell>{v.typeLabel}</TableCell>
            <TableCell className="text-muted-foreground">{v.make} {v.model}</TableCell>
            <TableCell className="text-right font-mono">{formatNumber(v.maxPayloadKg)} kg</TableCell>
            <TableCell className="text-right font-mono">{v.loadedFuelPer100 ?? <Unknown label="—" />}</TableCell>
            <TableCell className="text-muted-foreground">{v.providerName}</TableCell>
            <TableCell><AvailabilityBadge status={v.availability} /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function RatesTable({ rates }: { rates: Rate[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Rate</TableHead>
          <TableHead>Type</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Unit</TableHead>
          <TableHead>Source</TableHead>
          <TableHead>Freshness</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rates.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-medium">{r.label}</TableCell>
            <TableCell className="text-muted-foreground">{titleCaseFromSnake(r.type)}</TableCell>
            <TableCell className="text-right font-mono">
              {r.unit.includes("fraction") ? `${(r.amount * 100).toFixed(0)}%` : formatNPR(r.amount)}
            </TableCell>
            <TableCell className="text-muted-foreground">{r.unit}</TableCell>
            <TableCell className="text-muted-foreground">{r.source}</TableCell>
            <TableCell>{r.verifiedAt ? <Freshness iso={r.verifiedAt} /> : <Unknown label="unverified" />}</TableCell>
            <TableCell><Badge variant={r.status === "active" ? "success" : "muted"}>{r.status}</Badge></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const COND_VARIANT: Record<RoadConditionReport["state"], React.ComponentProps<typeof Badge>["variant"]> = {
  current: "success",
  historical: "muted",
  expired: "muted",
  active_closure: "destructive",
  unverified: "warning",
};

export function RoadConditionsTable({ reports }: { reports: RoadConditionReport[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Road</TableHead>
          <TableHead>Condition</TableHead>
          <TableHead>Severity</TableHead>
          <TableHead>Reporter</TableHead>
          <TableHead>Reported</TableHead>
          <TableHead>Confidence</TableHead>
          <TableHead>State</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reports.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-medium">{r.roadName}</TableCell>
            <TableCell>{titleCaseFromSnake(r.condition)}</TableCell>
            <TableCell className="text-muted-foreground">{titleCaseFromSnake(r.severity)}</TableCell>
            <TableCell className="text-muted-foreground">{r.reporter}</TableCell>
            <TableCell className="text-muted-foreground">{formatDate(r.reportedAt)}</TableCell>
            <TableCell className="text-muted-foreground">{titleCaseFromSnake(r.confidence)}</TableCell>
            <TableCell><Badge variant={COND_VARIANT[r.state]}>{titleCaseFromSnake(r.state)}</Badge></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
