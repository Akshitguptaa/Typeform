"use client";

import { Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { tint } from "@/lib/theme";
import type { InputProps } from "./types";

/**
 * Dropdown as a searchable list (Typeform-style): type to filter, arrows to move, Enter to pick.
 * Enter on an already-selected option advances to the next question.
 */
export function DropdownInput({ question, value, onChange, onEnter, autoFocus = true }: InputProps) {
  const choices = useMemo(() => question.properties.choices ?? [], [question.properties.choices]);
  const selected = typeof value === "string" ? value : "";
  const [query, setQuery] = useState(selected);
  const [highlight, setHighlight] = useState(() => Math.max(choices.indexOf(selected), 0));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // While the field still shows the selected label, show every option; otherwise filter by what was typed.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q && query !== selected ? choices.filter((c) => c.toLowerCase().includes(q)) : choices;
  }, [choices, query, selected]);

  const choose = (choice: string) => {
    onChange(choice);
    setQuery(choice);
    // The list shows every option again once something is selected: keep the highlight on it so a
    // second Enter confirms this choice (and advances) instead of picking the first row.
    setHighlight(Math.max(choices.indexOf(choice), 0));
  };

  return (
    <div>
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded="true"
        aria-controls={`${question.id}-options`}
        aria-label={question.title || "Choose an option"}
        value={query}
        placeholder="Type or select an option"
        className="tf-input w-full bg-transparent py-2 text-[24px] outline-none md:text-[30px]"
        onChange={(e) => {
          setQuery(e.target.value);
          setHighlight(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, filtered.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            const target = filtered[highlight];
            if (selected && (!target || target === selected)) onEnter();
            else if (target) choose(target);
          }
        }}
      />

      <ul
        id={`${question.id}-options`}
        role="listbox"
        className="thin-scroll mt-3 max-h-[260px] max-w-[420px] overflow-y-auto rounded-[4px] border"
        style={{ borderColor: tint(40), background: tint(6) }}
      >
        {filtered.length === 0 && <li className="px-3 py-2 text-[16px] opacity-60">No matches</li>}
        {filtered.map((choice, i) => {
          const active = choice === selected;
          return (
            <li key={choice} role="option" aria-selected={active}>
              <button
                type="button"
                onMouseEnter={() => setHighlight(i)}
                onClick={() => choose(choice)}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-[18px]"
                style={{
                  color: "var(--tf-answer)",
                  background: i === highlight ? tint(18) : "transparent",
                  fontWeight: active ? 600 : 400,
                }}
              >
                <span className="break-words">{choice}</span>
                {active && <Check size={18} strokeWidth={3} />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
