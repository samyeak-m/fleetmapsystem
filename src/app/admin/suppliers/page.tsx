"use client";
import Link from "next/link";
import { Star } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/common/status-badge";
import { SupplierLogo } from "@/components/marketplace/supplier-logo";
import { AddSupplierDialog } from "@/features/create/create-dialogs";
import { useSuppliers } from "@/lib/api/hooks";

export default function AdminSuppliersPage() {
  const { data, isLoading } = useSuppliers();
  return (
    <div>
      <PageHeader title="Suppliers" description="Businesses selling on the marketplace and their verification status." action={<AddSupplierDialog />} />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>Verification</TableHead>
                  <TableHead className="text-right">Rating</TableHead>
                  <TableHead className="text-right">Products</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.map((s) => (
                  <TableRow key={s.id} className="relative cursor-pointer">
                    <TableCell>
                      <span className="flex items-center gap-3">
                        <SupplierLogo supplier={s} className="size-10 rounded-lg text-sm" />
                        <span className="min-w-0">
                          <Link
                            href={`/admin/products?supplier=${encodeURIComponent(s.id)}`}
                            className="block font-medium after:absolute after:inset-0 hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary"
                          >
                            {s.name}
                          </Link>
                          {s.about ? <span className="block max-w-xs truncate text-xs text-muted-foreground">{s.about}</span> : null}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>{s.district}</TableCell>
                    <TableCell>
                      <StatusBadge variant={s.verified ? "success" : "warning"}>{s.verified ? "Verified" : "Pending review"}</StatusBadge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {s.rating == null ? (
                        <span className="text-muted-foreground">No ratings</span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Star className="size-3.5 fill-warning text-warning" />
                          {s.rating.toFixed(1)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s.productCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
