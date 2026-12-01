"use client";

import { useEffect, useRef } from "react";
import { MAX_SHORT_TEXT } from "@/lib/validation";
import type { InputProps } from "./types";

/** Single-line text and email: the big underlined field. */
export function TextInput({ question, value, onChange, onEnter }: InputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const isEmail = question.type === "email";

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <input
      ref={ref}
      type={isEmail ? "email" : "text"}
      inputMode={isEmail ? "email" : "text"}
      autoComplete={isEmail ? "email" : "off"}
      value={typeof value === "string" ? value : ""}
      maxLength={MAX_SHORT_TEXT}
      placeholder={question.properties.placeholder || "Type your answer here..."}
      aria-label={question.title || "Your answer"}
      className="tf-input w-full bg-transparent py-2 text-[24px] outline-none md:text-[30px]"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onEnter();
        }
      }}
    />
  );
}
