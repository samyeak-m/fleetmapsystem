"use client";
import * as React from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/common/status-badge";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { Users } from "lucide-react";
import type { Role } from "@/types";
import { AddUserDialog } from "@/features/create/create-dialogs";
import { ROLE_LABEL } from "@/lib/auth/context";
import { useUsers } from "@/lib/api/hooks";

export default function AdminUsersPage() {
  const { data, isLoading } = useUsers();
  const [role, setRole] = React.useState<Role | "all">("all");
  const rows = data ?? [];
  const shown = role === "all" ? rows : rows.filter((u) => u.role === role);
  return (
    <div>
      <PageHeader
        title="Users"
        description="Platform accounts and their roles. Permissions are enforced on the backend, not by hiding buttons."
        action={<AddUserDialog />}
      />
      {isLoading ? null : (
        <CountTabs
          label="Filter by role"
          value={role}
          onChange={setRole}
          tabs={[
            { key: "all", label: "All", count: rows.length },
            ...(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ key: r, label: ROLE_LABEL[r], count: rows.filter((u) => u.role === r).length })),
          ]}
        />
      )}
      <Card className="mt-4 overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : !shown.length ? (
            <EmptyState icon={<Users />} title="No users with this role" description="Add one with the add user button." className="m-4" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <span className="block font-medium">{u.name}</span>
                      <span className="block text-xs text-muted-foreground">{u.email}</span>
                    </TableCell>
                    <TableCell>{ROLE_LABEL[u.role]}</TableCell>
                    <TableCell>
                      <StatusBadge variant={u.active ? "success" : "muted"}>{u.active ? "Active" : "Suspended"}</StatusBadge>
                    </TableCell>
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
