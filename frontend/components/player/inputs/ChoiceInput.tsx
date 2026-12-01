"use client";

import { Check } from "lucide-react";
import { tint } from "@/lib/theme";
import { KeyBadge } from "../parts";
import type { InputProps } from "./types";
import { useKeyShortcuts } from "./useKeys";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Multiple choice: lettered options. Single-select auto-advances; multi-select toggles. */
export function ChoiceInput({ question, value, onChange, onChoose }: InputProps) {
  const choices = question.properties.choices ?? [];
  const multiple = !!question.properties.allow_multiple;
  const selected: string[] = multiple ? (Array.isArray(value) ? value : []) : typeof value === "string" ? [value] : [];

  const pick = (choice: string) => {
    if (multiple) {
      onChange(selected.includes(choice) ? selected.filter((c) => c !== choice) : [...selected, choice]);
    } else {
      onChoose(choice);
    }
  };

  useKeyShortcuts((e) => {
    const index = LETTERS.indexOf(e.key.toUpperCase());
    if (e.key.length === 1 && index >= 0 && index < choices.length) {
      e.preventDefault();
      pick(choices[index]);
    }
  });

  if (choices.length === 0) return <p className="opacity-60">No options have been added yet.</p>;

  return (
    <div role={multiple ? "group" : "radiogroup"} aria-label={question.title} className="max-w-[420px]">
      {multiple && <p className="mb-3 text-[14px] opacity-70">Choose as many as you like</p>}
      <div className="flex flex-col gap-2">
        {choices.map((choice, i) => {
          const active = selected.includes(choice);
          return (
            <button
              key={choice}
              type="button"
              role={multiple ? "checkbox" : "radio"}
              aria-checked={active}
              onClick={() => pick(choice)}
              className="flex min-h-10 w-full items-center gap-3 rounded-[4px] border px-3 py-1.5 text-left text-[18px] transition hover:brightness-95 md:text-[20px]"
              style={{
                color: "var(--tf-answer)",
                borderColor: active ? "var(--tf-answer)" : tint(60),
                borderWidth: active ? 2 : 1,
                background: active ? tint(24) : tint(8),
              }}
            >
              <KeyBadge active={active}>{LETTERS[i]}</KeyBadge>
              <span className="flex-1 break-words">{choice}</span>
              {active && <Check size={18} strokeWidth={3} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
