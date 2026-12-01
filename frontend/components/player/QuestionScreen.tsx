"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import type { AnswerValue, FileAnswer, Question } from "@/lib/types";
import { inputFor } from "./inputs";
import { EnterHint, ErrorBubble, PlayerButton } from "./parts";

interface QuestionScreenProps {
  question: Question;
  number: number;
  value: AnswerValue | undefined;
  error?: string;
  /** Increments each time validation fails, to replay the shake animation. */
  shake: number;
  isLast: boolean;
  submitting?: boolean;
  submitError?: string | null;
  onChange: (value: AnswerValue) => void;
  onEnter: () => void;
  onChoose: (value: AnswerValue) => void;
  uploadFile: (questionId: string, file: File) => Promise<FileAnswer>;
}

/** One full question: number, title, description, input, validation message and the OK button. */
export function QuestionScreen({
  question,
  number,
  value,
  error,
  shake,
  isLast,
  submitting,
  submitError,
  onChange,
  onEnter,
  onChoose,
  uploadFile,
}: QuestionScreenProps) {
  const Input = inputFor(question.type);
  const shakeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = shakeRef.current;
    if (!shake || !el) return;
    el.classList.remove("tf-shake");
    void el.offsetWidth; // restart the animation
    el.classList.add("tf-shake");
  }, [shake]);

  return (
    <div className="flex w-full gap-3 md:gap-4">
      <div
        className="flex w-10 shrink-0 items-center justify-end gap-0.5 pt-[5px] text-[18px] font-medium md:w-12 md:text-[20px]"
        style={{ color: "var(--tf-answer)", alignSelf: "flex-start" }}
        aria-hidden="true"
      >
        {number}
        <ArrowRight size={16} strokeWidth={2.5} />
      </div>

      <div className="min-w-0 flex-1">
        <h1 className="text-[24px] leading-snug font-medium md:text-[28px]">
          {question.title || "Untitled question"}
          {question.required && <span style={{ color: "var(--tf-answer)" }}> *</span>}
        </h1>
        {question.description && (
          <p className="mt-2 text-[18px] leading-snug whitespace-pre-line opacity-70 md:text-[20px]">
            {question.description}
          </p>
        )}

        <div ref={shakeRef} className="mt-7">
          <Input
            question={question}
            value={value}
            onChange={onChange}
            onEnter={onEnter}
            onChoose={onChoose}
            uploadFile={uploadFile}
          />
        </div>

        {error && <ErrorBubble>{error}</ErrorBubble>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <PlayerButton onClick={onEnter} loading={submitting} showCheck={!isLast}>
            {isLast ? "Submit" : "OK"}
          </PlayerButton>
          {question.type === "long_text" ? (
            <span className="hidden items-center text-[12px] opacity-70 sm:inline-flex">
              <strong className="mr-1 font-semibold">Shift ⇧ + Enter ↵</strong> to make a line break
            </span>
          ) : (
            <EnterHint />
          )}
        </div>

        {submitError && <ErrorBubble>{submitError}</ErrorBubble>}
      </div>
    </div>
  );
}
