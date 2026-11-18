"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyValue({
  value,
  label,
  large,
}: {
  value: string;
  label: string;
  large?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    if (!value || value === "—") return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
        {label}
      </p>
      <button
        type="button"
        onClick={onCopy}
        title="Copy"
        className={cn(
          "group mt-1.5 flex w-full items-center gap-2 rounded-[9px] border border-[var(--border)] bg-white px-3 py-2.5 text-left transition hover:border-[var(--accent)]/50",
          large ? "min-h-[3.25rem]" : "min-h-[2.75rem]",
        )}
      >
        <span
          className={cn(
            "min-w-0 flex-1 break-all font-mono font-semibold tracking-tight text-[var(--navy)]",
            large ? "text-[15px] sm:text-[16px]" : "text-[13px] sm:text-[14px]",
          )}
        >
          {value || "—"}
        </span>
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)]">
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </span>
      </button>
    </div>
  );
}
