"use client";

import { Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { typeMeta } from "@/lib/questionTypes";
import { THANKS_ID, WELCOME_ID, type Builder } from "./useBuilder";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

/** Right panel: settings for whatever is selected in the list. */
export function SettingsPanel({ builder }: { builder: Builder }) {
  const { form, questions, selectedId } = builder;
  if (!form) return null;

  if (selectedId === WELCOME_ID) {
    return (
      <div className="space-y-5 p-4">
        <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Welcome screen</h2>
        <ToggleRow
          label="Show welcome screen"
          hint="Greet respondents before the first question."
          checked={form.welcome.enabled}
          onChange={(enabled) => builder.updateWelcome({ enabled })}
        />
      </div>
    );
  }

  if (selectedId === THANKS_ID) {
    return (
      <div className="p-4">
        <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Thank you screen</h2>
        <p className="mt-3 text-sm text-muted">Shown after a respondent submits the form.</p>
      </div>
    );
  }

  const question = questions.find((q) => q.id === selectedId);
  if (!question) {
    return <p className="p-4 text-sm text-muted">Select a question to edit its settings.</p>;
  }
  const meta = typeMeta(question.type);
  const Icon = meta.icon;

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-md text-white" style={{ background: meta.color }}>
          <Icon size={18} />
        </span>
        <div>
          <div className="text-sm font-semibold">{meta.label}</div>
          <div className="text-xs text-muted">{meta.description}</div>
        </div>
      </div>

      <ToggleRow
        label="Required"
        hint="Respondents must answer before they can continue."
        checked={question.required}
        onChange={(required) => builder.updateQuestion(question.id, { required })}
      />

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
