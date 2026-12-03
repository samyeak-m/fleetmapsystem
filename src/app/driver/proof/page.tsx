"use client";
import * as React from "react";
import { toast } from "sonner";
import { Camera, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export default function DriverProofPage() {
  const [coords, setCoords] = React.useState<string | null>(null);
  const [locating, setLocating] = React.useState(false);

  function captureLocation() {
    if (!("geolocation" in navigator)) {
      toast.error("Geolocation not available on this device.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords(`${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`); setLocating(false); toast.success("Location captured"); },
      () => { setLocating(false); toast.error("Location permission denied."); },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Proof of delivery submitted (demo)");
  }

  return (
    <div>
      <h1 className="font-display text-xl font-bold">Proof of delivery</h1>
      <p className="text-sm text-muted-foreground">ORD-2041 · Jhamsikhel, Lalitpur</p>

      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        <button
          type="button"
          onClick={() => toast("Camera capture (demo)")}
          className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 text-muted-foreground"
        >
          <Camera className="size-7" />
          <span className="text-sm">Add delivery photo</span>
        </button>

        <div className="grid gap-2">
          <Label htmlFor="rn">Receiver name</Label>
          <Input id="rn" placeholder="Who received the delivery?" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="rc">Receiver contact</Label>
          <Input id="rc" inputMode="tel" placeholder="98XXXXXXXX" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="rm">Remarks</Label>
          <Textarea id="rm" rows={3} placeholder="Any notes about the delivery" />
        </div>

        <div className="rounded-lg border border-border p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-medium"><MapPin className="size-4 text-primary" /> GPS stamp</span>
            <Button type="button" variant="outline" size="sm" onClick={captureLocation} disabled={locating}>
              {locating ? "Locating…" : "Capture"}
            </Button>
          </div>
          <p className="mt-2 font-mono text-xs text-muted-foreground">{coords ?? "Not captured"}</p>
        </div>

        <Button type="submit" size="lg" className="w-full">Submit proof of delivery</Button>
      </form>
    </div>
  );
}
