"use client";

import { useEffect, useRef, type CSSProperties } from "react";

interface AutoTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  ariaLabel: string;
  maxLength?: number;
  onFocus?: () => void;
}

/** A textarea that grows with its content (no inner scrollbar). */
export function AutoTextarea({ value, onChange, placeholder, className, style, ariaLabel, maxLength, onFocus }: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      maxLength={maxLength}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
      style={{ overflow: "hidden", ...style }}
      onFocus={onFocus}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))} // titles are single paragraphs
    />
  );
}
