"use client";

import { Eye, X } from "lucide-react";
import { useEffect, useMemo } from "react";
import { FormPlayer } from "@/components/player/FormPlayer";
import type { Builder } from "./useBuilder";

/** Full-screen run-through of the form exactly as respondents get it (nothing is saved). */
export function PreviewOverlay({ builder, onClose }: { builder: Builder; onClose: () => void }) {
  const form = builder.form!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Snapshot at open: edits are not possible while the overlay is up.
  const playerForm = useMemo(
    () => ({
      title: form.title,
      welcome: form.welcome,
      thank_you: form.thank_you,
      theme: form.theme,
      questions: builder.previewQuestions,
    }),
    [form.title, form.welcome, form.thank_you, form.theme, builder.previewQuestions],
  );

  return (
    <div className="fixed inset-0 z-50 bg-black" role="dialog" aria-modal="true" aria-label="Form preview">
      <FormPlayer form={playerForm} preview className="h-full" />
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
        <span className="pointer-events-auto flex items-center gap-2 rounded-full bg-black/80 py-1.5 pr-1.5 pl-3 text-xs text-white shadow-lg">
          <Eye size={14} /> Preview mode. Responses aren&apos;t saved.
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-medium transition hover:bg-white/25"
          >
            <X size={13} /> Exit preview
          </button>
        </span>
      </div>
    </div>
  );
}
