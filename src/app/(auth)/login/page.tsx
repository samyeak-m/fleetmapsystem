"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RolePicker } from "@/features/authentication/role-picker";
import { useAuth } from "@/lib/auth/context";

export default function LoginPage() {
  const { setRole } = useAuth();
  const router = useRouter();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRole("buyer");
    router.push("/buyer");
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">Welcome back to BuildHaul.</p>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="you@example.com" defaultValue="buyer@demo.np" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" placeholder="••••••••" defaultValue="demo" />
        </div>
        <Button type="submit" size="lg">Sign in as buyer</Button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>

      <RolePicker />

      <p className="mt-6 text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">Create an account</Link>
      </p>
    </div>
  );
}
