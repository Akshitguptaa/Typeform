"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { tint } from "@/lib/theme";

interface TopProgressProps {
  percent: number;
}

/** Thin progress line pinned to the top edge. */
export function TopProgress({ percent }: TopProgressProps) {
  return (
    <div
      className="absolute inset-x-0 top-0 z-10 h-1"
      style={{ background: tint(15) }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label="Form progress"
    >
      <div
        className="h-full transition-[width] duration-500 ease-out"
        style={{ width: `${percent}%`, background: "var(--tf-answer)" }}
      />
    </div>
  );
}

interface BottomBarProps {
  answered: number;
  total: number;
  percent: number;
  canGoBack: boolean;
  onBack: () => void;
  onNext: () => void;
}

/** Bottom-left progress text, bottom-right up/down navigation and the product badge. */
export function BottomBar({ answered, total, percent, canGoBack, onBack, onNext }: BottomBarProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 px-5 pb-4 md:px-8 md:pb-6">
      <div className="pointer-events-auto w-40 md:w-56">
        <div className="mb-1.5 text-[13px] opacity-80">
          {answered} of {total} answered
        </div>
        <div className="h-1 overflow-hidden rounded-full" style={{ background: tint(18) }}>
          <div
            className="h-full rounded-full transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%`, background: "var(--tf-answer)" }}
          />
        </div>
      </div>

      <div className="pointer-events-auto flex items-center gap-3">
        <span
          className="hidden rounded-[4px] border px-2.5 py-1.5 text-[12px] opacity-80 sm:inline-block"
          style={{ borderColor: tint(35) }}
        >
          Powered by <strong className="font-semibold">Typeform Builder</strong>
        </span>
        <div className="flex overflow-hidden rounded-[4px] shadow-sm">
          <button
            type="button"
            aria-label="Previous question"
            onClick={onBack}
            disabled={!canGoBack}
            className="grid h-8 w-8 place-items-center transition hover:opacity-90 disabled:opacity-40"
            style={{ background: "var(--tf-button)", color: "var(--tf-button-text)" }}
          >
            <ChevronUp size={20} />
          </button>
          <span className="w-px" style={{ background: "color-mix(in srgb, var(--tf-button-text) 30%, transparent)" }} />
          <button
            type="button"
            aria-label="Next question"
            onClick={onNext}
            className="grid h-8 w-8 place-items-center transition hover:opacity-90"
            style={{ background: "var(--tf-button)", color: "var(--tf-button-text)" }}
          >
            <ChevronDown size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
