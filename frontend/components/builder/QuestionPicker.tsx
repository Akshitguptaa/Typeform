"use client";

import { Modal } from "@/components/ui/Modal";
import { QUESTION_TYPES } from "@/lib/questionTypes";
import type { QuestionType } from "@/lib/types";

interface QuestionPickerProps {
  open: boolean;
  onClose: () => void;
  onPick: (type: QuestionType) => void;
}

/** "Add content" dialog: choose a question type. */
export function QuestionPicker({ open, onClose, onPick }: QuestionPickerProps) {
  return (
    <Modal open={open} onClose={onClose} title="Add a question" size="lg">
      <ul className="grid gap-2 sm:grid-cols-2">
        {QUESTION_TYPES.map(({ type, label, description, icon: Icon, color }) => (
          <li key={type}>
            <button
              type="button"
              onClick={() => {
                onPick(type);
                onClose();
              }}
              className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition hover:border-border-strong hover:bg-surface-2"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md text-white" style={{ background: color }}>
                <Icon size={20} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{label}</span>
                <span className="block truncate text-xs text-muted">{description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">
        More question types such as payment are coming soon.
      </p>
    </Modal>
  );
}
