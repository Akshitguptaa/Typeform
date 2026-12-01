"use client";

import { useState } from "react";
import { ThankYouView, WelcomeView } from "@/components/player/EndScreens";
import { QuestionScreen } from "@/components/player/QuestionScreen";
import { themeStyle } from "@/lib/theme";
import type { AnswerValue, FileAnswer } from "@/lib/types";
import { THANKS_ID, WELCOME_ID, type Builder } from "./useBuilder";

/** Fake upload for the canvas: shows the file card without sending anything to the server. */
const previewUpload = async (_questionId: string, file: File): Promise<FileAnswer> => ({
  id: `preview-${file.name}`,
  name: file.name,
  size: file.size,
  mime: file.type,
});

/**
 * Center pane: the selected question rendered exactly as respondents will see it (same
 * QuestionScreen + theme variables), with the title and description editable in place.
 */
export function CanvasPreview({ builder, device }: { builder: Builder; device: "desktop" | "mobile" }) {
  const { form, questions, previewQuestions, selectedId } = builder;
  const [demo, setDemo] = useState<Record<string, AnswerValue>>({});
  if (!form) return null;

  const index = questions.findIndex((q) => q.id === selectedId);
  const question = previewQuestions[index];

  let content: React.ReactNode;
  if (selectedId === WELCOME_ID) {
    content = <WelcomeView welcome={form.welcome} formTitle={form.title} onStart={() => undefined} />;
  } else if (selectedId === THANKS_ID) {
    content = <ThankYouView thankYou={form.thank_you} />;
  } else if (question) {
    content = (
      <div className="mx-auto w-full max-w-[720px] px-6">
        <QuestionScreen
          key={question.id}
          question={question}
          number={index + 1}
          value={demo[question.id]}
          shake={0}
          isLast={index === questions.length - 1}
          editable={{
            onTitleChange: (title) => builder.updateQuestion(question.id, { title }),
            onDescriptionChange: (description) => builder.updateQuestion(question.id, { description }),
          }}
          onChange={(value) => setDemo((d) => ({ ...d, [question.id]: value }))}
          onChoose={(value) => setDemo((d) => ({ ...d, [question.id]: value }))}
          onEnter={() => undefined}
          uploadFile={previewUpload}
        />
      </div>
    );
  } else {
    content = (
      <p className="px-6 text-center text-[20px] opacity-70">
        Add a question from the left panel to get started.
      </p>
    );
  }

  return (
    <div className="flex h-full items-start justify-center overflow-auto p-4 sm:p-6">
      <div
        className="relative flex min-h-[460px] w-full flex-col justify-center overflow-hidden rounded-xl border border-border py-12 shadow-lg transition-[max-width] duration-300"
        style={{ ...themeStyle(form.theme), maxWidth: device === "mobile" ? 390 : 1040 }}
        aria-label="Live preview"
      >
        {content}
      </div>
    </div>
  );
}
