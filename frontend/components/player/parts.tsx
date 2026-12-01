"use client";

import { AlertCircle, Check, CornerDownLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Spinner } from "@/components/ui/Spinner";

/** The red-ish bubble shown under an answer that failed validation. */
export function ErrorBubble({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-3 inline-flex items-center gap-2 rounded px-3 py-1.5 text-[14px] font-medium"
      style={{
        color: "#d6243f",
        background: "color-mix(in srgb, #d6243f 12%, var(--tf-bg))",
      }}
    >
      <AlertCircle size={16} />
      {children}
    </div>
  );
}

/** "press Enter ↵" style hint. */
export function EnterHint({ prefix = "press" }: { prefix?: string }) {
  return (
    <span className="hidden items-center gap-1 text-[12px] opacity-70 sm:inline-flex">
      {prefix} <strong className="font-semibold">Enter</strong>
      <CornerDownLeft size={12} />
    </span>
  );
}

/** The primary action button ("OK ✓", "Submit", "Start"). */
export function PlayerButton({
  children,
  onClick,
  loading,
  showCheck = true,
}: {
  children: ReactNode;
  onClick: () => void;
  loading?: boolean;
  showCheck?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="inline-flex h-10 items-center gap-1.5 rounded-[4px] px-4 text-[20px] font-medium shadow-sm transition hover:opacity-90 active:scale-[0.98] disabled:opacity-70"
      style={{ background: "var(--tf-button)", color: "var(--tf-button-text)" }}
    >
      {children}
      {loading ? <Spinner size={18} /> : showCheck && <Check size={20} strokeWidth={2.5} />}
    </button>
  );
}

/** A small letter badge used by choice buttons (A, B, C... or Y/N). */
export function KeyBadge({ children, active }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className="grid h-6 min-w-6 shrink-0 place-items-center rounded-[3px] border px-1 text-[12px] font-semibold uppercase"
      style={{
        borderColor: "var(--tf-answer)",
        background: active ? "var(--tf-answer)" : "var(--tf-bg)",
        color: active ? "var(--tf-bg)" : "var(--tf-answer)",
      }}
    >
      {children}
    </span>
  );
}
