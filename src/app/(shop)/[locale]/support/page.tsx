"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function SupportPage() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: String(form.get("email")),
        subject: String(form.get("subject")),
        message: String(form.get("message")),
        orderId: String(form.get("orderId") || "") || undefined,
      }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error ?? "Failed to submit");
      return;
    }
    setMessage("Support request submitted. We will reply by email.");
    event.currentTarget.reset();
  }

  return (
    <div className="container-shell max-w-2xl py-12">
      <h1 className="text-3xl font-bold">Support</h1>
      <p className="mt-2 text-[var(--text-secondary)]">
        Questions about payments, delivery, or an existing order? Send a
        request. Include your order number so we can help faster.
      </p>
      <form onSubmit={onSubmit} className="surface mt-6 space-y-4 p-5">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="orderId">Order ID (optional)</Label>
          <Input id="orderId" name="orderId" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" name="subject" required className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="message">Message</Label>
          <Textarea id="message" name="message" required className="mt-1.5" />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {message && <p className="text-sm text-emerald-400">{message}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Sending..." : "Submit request"}
        </Button>
      </form>
    </div>
  );
}
