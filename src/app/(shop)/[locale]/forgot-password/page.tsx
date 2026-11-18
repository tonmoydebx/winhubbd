"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const form = new FormData(event.currentTarget);
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: String(form.get("email")) }),
    });
    setLoading(false);
    setMessage(
      "If that email exists, a reset link has been generated. Check server logs in development or configure email delivery in production.",
    );
  }

  return (
    <div className="container-shell flex justify-center py-16">
      <form onSubmit={onSubmit} className="surface w-full max-w-md space-y-4 p-6">
        <h1 className="text-2xl font-bold">Forgot password</h1>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required className="mt-1.5" />
        </div>
        {message && (
          <p className="text-sm text-[var(--text-secondary)]">{message}</p>
        )}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Submitting..." : "Send reset link"}
        </Button>
      </form>
    </div>
  );
}
