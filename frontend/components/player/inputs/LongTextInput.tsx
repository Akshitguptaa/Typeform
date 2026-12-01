"use client";

import { useEffect, useRef } from "react";
import { MAX_LONG_TEXT } from "@/lib/validation";
import type { InputProps } from "./types";

/** Multi-line answer. Enter advances; Shift+Enter inserts a line break (as in Typeform). */
export function LongTextInput({ question, value, onChange, onEnter, autoFocus = true }: InputProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const text = typeof value === "string" ? value : "";

  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Grow with content instead of scrolling inside a tiny box.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    // +1 for the bottom border (scrollHeight excludes it under border-box sizing).
    el.style.height = `${el.scrollHeight + 1}px`;
    // Only show a scrollbar once the box hits its max height.
    el.style.overflowY = el.scrollHeight > window.innerHeight * 0.4 ? "auto" : "hidden";
  }, [text]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={text}
      maxLength={MAX_LONG_TEXT}
      placeholder={question.properties.placeholder || "Type your answer here..."}
      aria-label={question.title || "Your answer"}
      className="tf-input max-h-[40vh] w-full resize-none bg-transparent py-2 text-[24px] outline-none md:text-[30px]"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          onEnter();
        }
      }}
    />
  );
}
