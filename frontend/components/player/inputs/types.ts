import type { AnswerValue, FileAnswer, Question } from "@/lib/types";

/** Contract every question input component implements. */
export interface InputProps {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
  /** Enter was pressed: validate and move on. */
  onEnter: () => void;
  /** Set the answer and auto-advance (single-choice style inputs). */
  onChoose: (value: AnswerValue) => void;
  uploadFile: (questionId: string, file: File) => Promise<FileAnswer>;
  /** Focus the field on mount (off in the builder canvas so it doesn't steal focus from the title). */
  autoFocus?: boolean;
}
