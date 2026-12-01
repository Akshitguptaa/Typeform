"use client";

import { useEffect, useRef } from "react";
import type { InputProps } from "./types";

/** Numeric field. Stores a real number (or "" when blank) so validation and logic compare numerically. */
export function NumberInput({ question, value, onChange, onEnter }: InputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const { min, max } = question.properties;

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <input
      ref={ref}
      type="number"
      inputMode="decimal"
      step="any"
      min={min ?? undefined}
      max={max ?? undefined}
      value={typeof value === "number" ? value : ""}
      placeholder={question.properties.placeholder || "Type your answer here..."}
      aria-label={question.title || "Your answer"}
      className="tf-input tf-number w-full bg-transparent py-2 text-[24px] outline-none md:text-[30px]"
      onChange={(e) => {
        const raw = e.target.value;
        onChange(raw === "" || Number.isNaN(Number(raw)) ? "" : Number(raw));
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onEnter();
        }
      }}
    />
  );
}
