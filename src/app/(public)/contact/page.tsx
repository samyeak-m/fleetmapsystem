"use client";
import * as React from "react";
import { toast } from "sonner";
import { Mail, MapPin, Phone } from "lucide-react";
import { Container } from "@/components/common/container";
import { Eyebrow } from "@/components/common/misc";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function ContactPage() {
  const [sending, setSending] = React.useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (!data.get("name") || !data.get("email") || !data.get("message")) {
      toast.error("Please fill in your name, email and message.");
      return;
    }
    setSending(true);
    setTimeout(() => {
      setSending(false);
      form.reset();
      toast.success("Message sent (demo)", { description: "We'll get back to you shortly." });
    }, 600);
  }

  return (
    <Container className="grid gap-10 py-14 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <Eyebrow>Contact</Eyebrow>
        <h1 className="mt-3 font-display text-3xl font-bold">Get in touch</h1>
        <p className="mt-2 text-muted-foreground">
          Questions about supply, logistics or joining as a supplier or transporter? Send a message.
        </p>
        <ul className="mt-8 space-y-4 text-sm">
          <li className="flex items-center gap-3"><Mail className="size-5 text-primary" /> hello@buildhaul.example</li>
          <li className="flex items-center gap-3"><Phone className="size-5 text-primary" /> +977 1 000 0000</li>
          <li className="flex items-center gap-3"><MapPin className="size-5 text-primary" /> Kathmandu, Nepal</li>
        </ul>
      </div>

      <form onSubmit={onSubmit} className="rounded-lg border border-border bg-card p-6 shadow-xs">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" placeholder="Your name" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="you@example.com" required />
          </div>
        </div>
        <div className="mt-4 grid gap-2">
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" name="subject" placeholder="How can we help?" />
        </div>
        <div className="mt-4 grid gap-2">
          <Label htmlFor="message">Message</Label>
          <Textarea id="message" name="message" rows={5} placeholder="Write your message…" required />
        </div>
        <Button type="submit" className="mt-5" disabled={sending}>
          {sending ? "Sending…" : "Send message"}
        </Button>
      </form>
    </Container>
  );
}
