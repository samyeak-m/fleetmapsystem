"use client";
import * as React from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth/context";

export default function BuyerProfilePage() {
  const { user } = useAuth();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Profile saved (demo)");
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile" description="Your account and default delivery address." />
      <form onSubmit={onSubmit} className="grid gap-4">
        <Card>
          <CardHeader className="border-b"><CardTitle>Account</CardTitle></CardHeader>
          <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" defaultValue={user?.name ?? ""} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" defaultValue={user?.email ?? ""} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" inputMode="tel" placeholder="98XXXXXXXX" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="border-b"><CardTitle>Default delivery address</CardTitle></CardHeader>
          <CardContent className="grid gap-4 pt-5">
            <div className="grid gap-2">
              <Label htmlFor="addr">Site address</Label>
              <Textarea id="addr" rows={2} placeholder="Ward, tole, district" />
            </div>
          </CardContent>
        </Card>
        <Button type="submit" className="w-fit">Save changes</Button>
      </form>
    </div>
  );
}
