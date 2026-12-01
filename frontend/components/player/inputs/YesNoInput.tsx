"use client";

import { Check } from "lucide-react";
import { tint } from "@/lib/theme";
import { KeyBadge } from "../parts";
import type { InputProps } from "./types";
import { useKeyShortcuts } from "./useKeys";

const OPTIONS = [
  { label: "Yes", key: "Y", value: true },
  { label: "No", key: "N", value: false },
] as const;

/** Yes/No with Y and N shortcuts; auto-advances like Typeform. */
export function YesNoInput({ question, value, onChoose }: InputProps) {
  useKeyShortcuts((e) => {
    const option = OPTIONS.find((o) => o.key === e.key.toUpperCase());
    if (option) {
      e.preventDefault();
      onChoose(option.value);
    }
  });

  return (
    <div role="radiogroup" aria-label={question.title} className="flex max-w-[300px] flex-col gap-2">
      {OPTIONS.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChoose(o.value)}
            className="flex min-h-10 w-full items-center gap-3 rounded-[4px] border px-3 py-1.5 text-left text-[18px] transition hover:brightness-95 md:text-[20px]"
            style={{
              color: "var(--tf-answer)",
              borderColor: active ? "var(--tf-answer)" : tint(60),
              borderWidth: active ? 2 : 1,
              background: active ? tint(24) : tint(8),
            }}
          >
            <KeyBadge active={active}>{o.key}</KeyBadge>
            <span className="flex-1">{o.label}</span>
            {active && <Check size={18} strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}
