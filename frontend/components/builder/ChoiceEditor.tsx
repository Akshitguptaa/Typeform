"use client";

import { Plus, X } from "lucide-react";
import { useRef } from "react";
import { TextField } from "@/components/ui/Fields";
import type { QuestionDraft } from "@/lib/types";
import { MAX_CHOICES } from "@/lib/questionTypes";
import type { Builder } from "./useBuilder";

/** Edit the options of a multiple choice / dropdown question. */
export function ChoiceEditor({ question, builder }: { question: QuestionDraft; builder: Builder }) {
  const choices = question.properties.choices ?? [];
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const setChoices = (next: string[]) => builder.updateProperties(question.id, { choices: next });

  /** Renaming an option must not silently break a logic rule that targets the old label. */
  function rename(index: number, label: string) {
    const old = choices[index];
    const next = choices.map((c, i) => (i === index ? label : c));
    const rules = (question.logic.rules ?? []).map((r) => (r.value === old ? { ...r, value: label } : r));
    builder.updateQuestion(question.id, {
      properties: { ...question.properties, choices: next },
      logic: rules.length ? { ...question.logic, rules } : question.logic,
    });
  }

  function add() {
    if (choices.length >= MAX_CHOICES) return;
    setChoices([...choices, `Choice ${choices.length + 1}`]);
    // Focus the new row once it renders.
    window.setTimeout(() => inputs.current[choices.length]?.select(), 30);
  }

  return (
    <div className="space-y-2">
      {choices.map((choice, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded border border-border-strong text-[11px] font-semibold text-muted">
            {String.fromCharCode(65 + i)}
          </span>
          <TextField
            ref={(el) => {
              inputs.current[i] = el;
            }}
            value={choice}
            aria-label={`Choice ${i + 1}`}
            maxLength={120}
            className="h-9"
            onChange={(e) => rename(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
          <button
            type="button"
            aria-label={`Remove choice ${i + 1}`}
            disabled={choices.length <= 1}
            onClick={() => setChoices(choices.filter((_, j) => j !== i))}
            className="grid h-8 w-8 shrink-0 place-items-center rounded text-muted transition hover:bg-surface-2 hover:text-danger disabled:opacity-30"
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        disabled={choices.length >= MAX_CHOICES}
        className="flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-accent transition hover:bg-accent-soft disabled:opacity-40"
      >
        <Plus size={16} /> Add choice
      </button>
    </div>
  );
}
