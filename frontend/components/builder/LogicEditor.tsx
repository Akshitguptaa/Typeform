"use client";

import { GitBranch, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Fields";
import { END } from "@/lib/logic";
import { typeMeta } from "@/lib/questionTypes";
import type { LogicOp, LogicRule, QuestionDraft } from "@/lib/types";
import type { Builder } from "./useBuilder";

const NO_VALUE_OPS: LogicOp[] = ["is_answered", "is_not_answered"];

function opLabel(op: LogicOp, question: QuestionDraft): string {
  const multi = question.type === "multiple_choice" && question.properties.allow_multiple;
  switch (op) {
    case "equals":
      return multi ? "is exactly" : "is";
    case "not_equals":
      return multi ? "is not exactly" : "is not";
    case "contains":
      return multi ? "includes" : "contains";
    case "greater_than":
      return "is greater than";
    case "less_than":
      return "is less than";
    case "is_answered":
      return "is answered";
    case "is_not_answered":
      return "is not answered";
  }
}

/** A sensible starting value so a freshly added rule is immediately valid. */
function defaultValue(question: QuestionDraft, op: LogicOp): unknown {
  if (NO_VALUE_OPS.includes(op)) return undefined;
  if (question.type === "yes_no") return "yes";
  if (question.type === "multiple_choice" || question.type === "dropdown") return question.properties.choices?.[0] ?? "";
  if (question.type === "number" || question.type === "rating") return question.type === "rating" ? 3 : 0;
  return "";
}

function ValueInput({
  question,
  rule,
  onChange,
}: {
  question: QuestionDraft;
  rule: LogicRule;
  onChange: (value: unknown) => void;
}) {
  if (NO_VALUE_OPS.includes(rule.op)) return null;

  if (question.type === "yes_no") {
    return (
      <SelectField aria-label="Value" value={String(rule.value ?? "yes")} onChange={(e) => onChange(e.target.value)}>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </SelectField>
    );
  }
  if (question.type === "multiple_choice" || question.type === "dropdown") {
    const choices = question.properties.choices ?? [];
    // Keep a stale value selectable (e.g. its option was deleted) so the rule stays visible and fixable.
    const options = rule.value && !choices.includes(String(rule.value)) ? [String(rule.value), ...choices] : choices;
    return (
      <SelectField aria-label="Value" value={String(rule.value ?? "")} onChange={(e) => onChange(e.target.value)}>
        {options.map((c) => (
          <option key={c} value={c}>
            {c || "(blank choice)"}
          </option>
        ))}
      </SelectField>
    );
  }
  if (question.type === "rating") {
    const max = question.properties.rating_max ?? 5;
    return (
      <SelectField aria-label="Value" value={String(rule.value ?? 3)} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </SelectField>
    );
  }
  if (question.type === "number") {
    return (
      <TextField
        type="number"
        aria-label="Value"
        step="any"
        value={typeof rule.value === "number" ? rule.value : ""}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
      />
    );
  }
  return (
    <TextField aria-label="Value" value={String(rule.value ?? "")} placeholder="Text to compare" onChange={(e) => onChange(e.target.value)} />
  );
}

/** Right panel > Logic: "if the answer is X, jump to question Y". Jumps only go forward, so forms can't loop. */
export function LogicEditor({ question, builder }: { question: QuestionDraft; builder: Builder }) {
  const { questions } = builder;
  const index = questions.findIndex((q) => q.id === question.id);
  const later = questions.slice(index + 1);
  const meta = typeMeta(question.type);
  const rules = question.logic.rules ?? [];
  const defaultGoto = question.logic.default_goto ?? "";

  const save = (nextRules: LogicRule[], nextDefault: string | null) =>
    builder.updateQuestion(question.id, {
      logic: nextRules.length || nextDefault ? { rules: nextRules, default_goto: nextDefault } : {},
    });

  const updateRule = (i: number, patch: Partial<LogicRule>) =>
    save(
      rules.map((r, j) => (j === i ? { ...r, ...patch } : r)),
      question.logic.default_goto ?? null,
    );

  function addRule() {
    const op = meta.logicOps[0];
    const rule: LogicRule = { op, value: defaultValue(question, op), goto: later[0]?.id ?? END };
    save([...rules, rule], question.logic.default_goto ?? null);
  }

  const targetOptions = (
    <>
      {later.map((q, i) => (
        <option key={q.id} value={q.id}>
          {index + 2 + i}. {q.title || "Untitled question"}
        </option>
      ))}
      <option value={END}>End of form (thank you screen)</option>
    </>
  );

  return (
    <div className="space-y-5 p-4">
      <div className="flex items-start gap-2.5 rounded-lg bg-accent-soft p-3 text-sm">
        <GitBranch size={16} className="mt-0.5 shrink-0 text-accent" />
        <p>
          Send respondents to a different question based on their answer. Rules run top to bottom and the first match wins.
          Jumps can only go forward.
        </p>
      </div>

      {rules.length === 0 && <p className="text-sm text-muted">No rules yet. Without rules, everyone continues to the next question.</p>}

      <ul className="space-y-3">
        {rules.map((rule, i) => (
          <li key={i} className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-muted uppercase">{i === 0 ? "If" : "Else if"}</span>
              <button
                type="button"
                aria-label={`Remove rule ${i + 1}`}
                onClick={() =>
                  save(
                    rules.filter((_, j) => j !== i),
                    question.logic.default_goto ?? null,
                  )
                }
                className="grid h-7 w-7 place-items-center rounded text-muted transition hover:bg-surface-2 hover:text-danger"
              >
                <Trash2 size={14} />
              </button>
            </div>

            <SelectField
              aria-label="Condition"
              value={rule.op}
              onChange={(e) => {
                const op = e.target.value as LogicOp;
                updateRule(i, { op, value: NO_VALUE_OPS.includes(op) ? undefined : (rule.value ?? defaultValue(question, op)) });
              }}
            >
              {meta.logicOps.map((op) => (
                <option key={op} value={op}>
                  Answer {opLabel(op, question)}
                </option>
              ))}
            </SelectField>

            <ValueInput question={question} rule={rule} onChange={(value) => updateRule(i, { value })} />

            <div className="text-xs font-semibold tracking-wide text-muted uppercase">Then jump to</div>
            <SelectField
              aria-label="Jump to"
              value={later.some((q) => q.id === rule.goto) ? rule.goto : END}
              onChange={(e) => updateRule(i, { goto: e.target.value })}
            >
              {targetOptions}
            </SelectField>
          </li>
        ))}
      </ul>

      <Button variant="secondary" size="sm" onClick={addRule}>
        <Plus size={15} /> Add rule
      </Button>

      <div className="space-y-1.5 border-t border-border pt-4">
        <label className="block text-sm font-medium">Otherwise</label>
        <SelectField
          aria-label="Otherwise jump to"
          value={later.some((q) => q.id === defaultGoto) || defaultGoto === END ? defaultGoto : ""}
          onChange={(e) => save(rules, e.target.value || null)}
        >
          <option value="">Continue to the next question</option>
          {targetOptions}
        </SelectField>
        <p className="text-xs text-muted">Used when none of the rules above match.</p>
      </div>

      {later.length === 0 && (
        <p className="text-xs text-muted">This is the last question, so it can only jump to the end. Add questions after it to branch further.</p>
      )}
    </div>
  );
}
