"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABEL } from "@/lib/auth/context";
import type { Role } from "@/types";

const USERS: { name: string; email: string; role: Role; active: boolean }[] = [
  { name: "Anita Shrestha", email: "anita@demo.np", role: "buyer", active: true },
  { name: "Himalaya Cement Depot", email: "sales@himalaya.np", role: "supplier", active: true },
  { name: "Valley Movers", email: "ops@valleymovers.np", role: "transport", active: true },
  { name: "Dispatch Desk", email: "dispatch@buildhaul.np", role: "dispatcher", active: true },
  { name: "Ram Bahadur", email: "ram@demo.np", role: "driver", active: true },
  { name: "Everest Steel House", email: "info@evereststeel.np", role: "supplier", active: false },
];

export default function AdminUsersPage() {
  return (
    <div>
      <PageHeader title="Users" description="Platform accounts and their roles. Permissions are enforced on the backend, not by hiding buttons." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {USERS.map((u) => (
                <TableRow key={u.email}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>{ROLE_LABEL[u.role]}</TableCell>
                  <TableCell><Badge variant={u.active ? "success" : "muted"}>{u.active ? "Active" : "Suspended"}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
