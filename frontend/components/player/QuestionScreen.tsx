"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { AutoTextarea } from "@/components/ui/AutoTextarea";
import type { AnswerValue, FileAnswer, Question } from "@/lib/types";
import { inputFor } from "./inputs";
import { EnterHint, ErrorBubble, PlayerButton } from "./parts";

/** Builder canvas mode: title and description become inline-editable fields. */
export interface InlineEditing {
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
}

interface QuestionScreenProps {
  editable?: InlineEditing;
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
  editable,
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
        {editable ? (
          <>
            <div className="flex items-start gap-1">
              <AutoTextarea
                ariaLabel="Question title"
                value={question.title}
                placeholder="Your question here"
                onChange={editable.onTitleChange}
                className="min-w-0 flex-1 resize-none rounded bg-transparent text-[24px] leading-snug font-medium outline-none placeholder:opacity-40 hover:bg-black/5 focus:bg-black/5 md:text-[28px]"
              />
              {question.required && (
                <span className="text-[24px] leading-snug md:text-[28px]" style={{ color: "var(--tf-answer)" }}>
                  *
                </span>
              )}
            </div>
            <AutoTextarea
              ariaLabel="Question description"
              value={question.description}
              placeholder="Description (optional)"
              onChange={editable.onDescriptionChange}
              className="mt-2 w-full resize-none rounded bg-transparent text-[18px] leading-snug opacity-70 outline-none placeholder:opacity-60 hover:bg-black/5 focus:bg-black/5 md:text-[20px]"
            />
          </>
        ) : (
          <>
            <h1 className="text-[24px] leading-snug font-medium md:text-[28px]">
              {question.title || "Untitled question"}
              {question.required && <span style={{ color: "var(--tf-answer)" }}> *</span>}
            </h1>
            {question.description && (
              <p className="mt-2 text-[18px] leading-snug whitespace-pre-line opacity-70 md:text-[20px]">
                {question.description}
              </p>
            )}
          </>
        )}

        <div ref={shakeRef} className="mt-7">
          <Input
            question={question}
            value={value}
            onChange={onChange}
            onEnter={onEnter}
            onChoose={onChoose}
            uploadFile={uploadFile}
            autoFocus={!editable}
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
