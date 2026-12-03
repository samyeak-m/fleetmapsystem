"use client";
import { useRouter } from "next/navigation";
import type { Role } from "@/types";
import { ROLE_HOME, ROLE_LABEL, useAuth } from "@/lib/auth/context";
import { Building2, Headset, ShieldCheck, ShoppingCart, Truck, UserRound } from "lucide-react";

const ROLES: { role: Role; icon: typeof UserRound }[] = [
  { role: "buyer", icon: ShoppingCart },
  { role: "supplier", icon: Building2 },
  { role: "transport", icon: Truck },
  { role: "dispatcher", icon: Headset },
  { role: "admin", icon: ShieldCheck },
  { role: "driver", icon: UserRound },
];

/** Dev convenience — jump straight into any role's workspace (mock session). */
export function RolePicker() {
  const { setRole } = useAuth();
  const router = useRouter();

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Preview a workspace
      </p>
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map(({ role, icon: Icon }) => (
          <button
            key={role}
            onClick={() => { setRole(role); router.push(ROLE_HOME[role]); }}
            className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5 text-left text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent"
          >
            <Icon className="size-4 text-primary" /> {ROLE_LABEL[role]}
          </button>
        ))}
      </div>
    </div>
  );
}
