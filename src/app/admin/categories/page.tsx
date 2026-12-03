"use client";
import Image from "next/image";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/common/status-badge";
import { AddCategoryDialog } from "@/features/create/create-dialogs";
import { useCategories } from "@/lib/api/hooks";
import { sentenceFromSnake } from "@/lib/formatting";

export default function AdminCategoriesPage() {
  const { data, isLoading } = useCategories();
  return (
    <div>
      <PageHeader title="Categories" description="How products are grouped in the marketplace." action={<AddCategoryDialog />} />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead className="text-right">Products</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <span className="flex items-center gap-3">
                        <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                          {c.image ? <Image src={c.image} alt="" fill sizes="40px" className="object-cover" /> : null}
                        </span>
                        <span>
                          <span className="block font-medium">{c.name}</span>
                          <span className="block font-mono text-xs text-muted-foreground">/{c.slug}</span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge variant={c.kind === "machinery" ? "info" : "secondary"}>{sentenceFromSnake(c.kind)}</StatusBadge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{c.productCount}</TableCell>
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
