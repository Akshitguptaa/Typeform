"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import type { InputProps } from "./types";
import { useKeyShortcuts } from "./useKeys";

/** Star rating from 1 to `rating_max`. Hover previews, click (or press a digit) selects and advances. */
export function RatingInput({ question, value, onChoose }: InputProps) {
  const max = question.properties.rating_max ?? 5;
  const current = typeof value === "number" ? value : 0;
  const [hover, setHover] = useState(0);
  const shown = hover || current;
  const size = max > 7 ? 30 : 38;

  useKeyShortcuts((e) => {
    // 1-9 map to themselves; 0 means 10 (useful for a 10-point scale).
    if (!/^[0-9]$/.test(e.key)) return;
    const n = e.key === "0" ? 10 : Number(e.key);
    if (n >= 1 && n <= max) {
      e.preventDefault();
      onChoose(n);
    }
  });

  return (
    <div role="radiogroup" aria-label={question.title} className="flex flex-wrap gap-1.5" onMouseLeave={() => setHover(0)}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
        const filled = n <= shown;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === current}
            aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            onClick={() => onChoose(n)}
            className="flex flex-col items-center gap-1 rounded p-1 transition active:scale-95"
            style={{ color: "var(--tf-answer)" }}
          >
            <Star
              size={size}
              strokeWidth={1.5}
              fill={filled ? "currentColor" : "none"}
              style={{ transition: "fill 0.15s" }}
            />
            <span className="text-[12px] opacity-70">{n}</span>
          </button>
        );
      })}
    </div>
  );
}
