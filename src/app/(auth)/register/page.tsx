"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/context";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/auth/context";
import type { Role } from "@/types";
import { cn } from "@/lib/utils";

const PICKABLE: Role[] = ["buyer", "supplier", "transport"];

function RegisterForm() {
  const { setRole } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRoleState] = React.useState<Role>((params.get("as") as Role) || "buyer");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRole(role);
    router.push(ROLE_HOME[role]);
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Create account</h1>
      <p className="mt-1 text-sm text-muted-foreground">Join BuildHaul in a minute.</p>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {PICKABLE.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleState(r)}
            className={cn(
              "rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
              role === r ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-accent",
            )}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="mt-5 grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="org">{role === "buyer" ? "Full name" : "Business name"}</Label>
          <Input id="org" placeholder={role === "buyer" ? "Your name" : "Company name"} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="you@example.com" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" inputMode="tel" placeholder="98XXXXXXXX" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" placeholder="At least 8 characters" />
        </div>
        <Button type="submit" size="lg">Create {ROLE_LABEL[role].toLowerCase()} account</Button>
      </form>

      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
