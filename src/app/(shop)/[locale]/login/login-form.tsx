"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale } from "@/components/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeCallbackUrl } from "@/lib/security-shared";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { href } = useLocale();
  const callbackUrl = safeCallbackUrl(
    searchParams.get("callbackUrl"),
    href("/account"),
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: String(form.get("email")),
      password: String(form.get("password")),
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError("Invalid email or password.");
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="surface w-full max-w-md space-y-4 p-7">
      <div>
        <p className="eyebrow mb-2">winhubbd.com</p>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--navy)]">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Sign in to manage orders and your account.
        </p>
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required className="mt-1.5" />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          className="mt-1.5"
        />
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Signing in..." : "Sign in"}
      </Button>
      <p className="text-sm text-[var(--text-secondary)]">
        No account?{" "}
        <Link href={href("/register")} className="text-[var(--accent)]">
          Register
        </Link>
        {" · "}
        <Link href={href("/forgot-password")} className="text-[var(--accent)]">
          Forgot password
        </Link>
      </p>
    </form>
  );
}
