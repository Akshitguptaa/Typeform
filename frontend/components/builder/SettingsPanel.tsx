"use client";

import { Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Fields";
import { QUESTION_TYPES, typeMeta } from "@/lib/questionTypes";
import type { QuestionDraft, QuestionType } from "@/lib/types";
import { ChoiceEditor } from "./ChoiceEditor";
import { Field, ToggleRow } from "./Field";
import { ThankYouEditor, WelcomeEditor } from "./ScreenEditors";
import { THANKS_ID, WELCOME_ID, type Builder } from "./useBuilder";

/** Parse a numeric input: blank means "no limit". */
const toLimit = (raw: string): number | null => (raw.trim() === "" || Number.isNaN(Number(raw)) ? null : Number(raw));

function TypeSpecificSettings({ question, builder }: { question: QuestionDraft; builder: Builder }) {
  const props = question.properties;
  const set = (patch: QuestionDraft["properties"]) => builder.updateProperties(question.id, patch);

  switch (question.type) {
    case "short_text":
    case "long_text":
    case "email":
      return (
        <Field label="Placeholder" hint="Hint text shown inside the empty answer field.">
          <TextField value={props.placeholder ?? ""} maxLength={200} onChange={(e) => set({ placeholder: e.target.value })} />
        </Field>
      );

    case "number":
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minimum">
              <TextField
                type="number"
                value={props.min ?? ""}
                placeholder="No limit"
                onChange={(e) => set({ min: toLimit(e.target.value) })}
              />
            </Field>
            <Field label="Maximum">
              <TextField
                type="number"
                value={props.max ?? ""}
                placeholder="No limit"
                onChange={(e) => set({ max: toLimit(e.target.value) })}
              />
            </Field>
          </div>
          {props.min != null && props.max != null && props.min > props.max && (
            <p className="text-xs text-danger">The minimum is greater than the maximum, so no answer will be valid.</p>
          )}
        </div>
      );

    case "multiple_choice":
    case "dropdown":
      return (
        <div className="space-y-5">
          <Field label="Choices">
            <ChoiceEditor question={question} builder={builder} />
          </Field>
          {question.type === "multiple_choice" && (
            <ToggleRow
              label="Allow multiple selection"
              hint="Respondents can pick more than one option."
              checked={!!props.allow_multiple}
              onChange={(allow_multiple) => set({ allow_multiple })}
            />
          )}
        </div>
      );

    case "rating":
      return (
        <Field label="Number of stars">
          <SelectField value={props.rating_max ?? 5} onChange={(e) => set({ rating_max: Number(e.target.value) })}>
            {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>
                {n} stars
              </option>
            ))}
          </SelectField>
        </Field>
      );

    case "file_upload":
      return (
        <div className="space-y-4">
          <Field label="Maximum file size (MB)">
            <TextField
              type="number"
              min={0.1}
              max={25}
              step="any"
              value={props.max_size_mb ?? 10}
              onChange={(e) => set({ max_size_mb: Math.min(Math.max(Number(e.target.value) || 10, 0.1), 25) })}
            />
          </Field>
          <Field label="Allowed file types" hint="Comma-separated extensions, e.g. pdf, docx, png. Leave blank to allow any.">
            <TextField
              value={(props.allowed_extensions ?? []).join(", ")}
              placeholder="Any file type"
              onChange={(e) =>
                set({
                  allowed_extensions: e.target.value
                    .split(",")
                    .map((x) => x.trim().toLowerCase().replace(/^\./, ""))
                    .filter(Boolean),
                })
              }
            />
          </Field>
        </div>
      );

    default:
      return null;
  }
}

/** Right panel: settings for whatever is selected in the list. */
export function SettingsPanel({ builder }: { builder: Builder }) {
  const { form, questions, selectedId } = builder;
  if (!form) return null;

  if (selectedId === WELCOME_ID) return <WelcomeEditor builder={builder} />;
  if (selectedId === THANKS_ID) return <ThankYouEditor builder={builder} />;

  const question = questions.find((q) => q.id === selectedId);
  if (!question) {
    return <p className="p-4 text-sm text-muted">Select a question to edit its settings.</p>;
  }
  const meta = typeMeta(question.type);

  /** Switching type keeps the wording but resets type-specific options (and logic, whose operators may not apply). */
  function changeType(type: QuestionType) {
    builder.updateQuestion(question!.id, {
      type,
      properties: typeMeta(type).defaultProperties(),
      logic: {},
    });
  }

  return (
    <div className="space-y-6 p-4">
      <Field label="Question type">
        <div className="flex items-center gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md text-white" style={{ background: meta.color }}>
            <meta.icon size={18} />
          </span>
          <SelectField value={question.type} onChange={(e) => changeType(e.target.value as QuestionType)}>
            {QUESTION_TYPES.map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </SelectField>
        </div>
      </Field>

      <ToggleRow
        label="Required"
        hint="Respondents must answer before they can continue."
        checked={question.required}
        onChange={(required) => builder.updateQuestion(question.id, { required })}
      />

      <TypeSpecificSettings question={question} builder={builder} />

      <div className="flex gap-2 border-t border-border pt-4">
        <Button variant="secondary" size="sm" onClick={() => builder.duplicateQuestion(question.id)}>
          <Copy size={14} /> Duplicate
        </Button>
        <Button variant="secondary" size="sm" onClick={() => builder.deleteQuestion(question.id)}>
          <Trash2 size={14} /> Delete
        </Button>
      </div>
    </div>
  );
}
