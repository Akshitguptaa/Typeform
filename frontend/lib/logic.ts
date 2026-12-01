/**
 * Branching logic. Mirrors backend/app/services/logic.py: rules run in order and the first match
 * wins; otherwise `default_goto`; otherwise the next question in order. Jumps are forward-only
 * (the server prunes anything else), so a path always terminates.
 */
import { isEmpty } from "./validation";
import type { AnswerValue, Answers, LogicOp, Question, QuestionLogic } from "./types";

export const END = "end";

const asText = (v: unknown) => String(v ?? "").trim().toLowerCase();

function toNumber(v: unknown): number | null {
  if (typeof v === "boolean" || v === null || v === "" || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function asBool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  const t = asText(v);
  if (t === "true" || t === "yes") return true;
  if (t === "false" || t === "no") return false;
  return null;
}

export function ruleMatches(op: LogicOp, expected: unknown, answer: AnswerValue | undefined): boolean {
  if (op === "is_answered") return !isEmpty(answer);
  if (op === "is_not_answered") return isEmpty(answer);
  if (isEmpty(answer)) return false; // unanswered questions only match the is_* operators

  if (op === "equals" || op === "not_equals") {
    let result: boolean;
    if (typeof answer === "boolean") {
      result = answer === asBool(expected);
    } else if (Array.isArray(answer)) {
      const wanted = Array.isArray(expected) ? expected : [expected];
      result = JSON.stringify(answer.map(asText).sort()) === JSON.stringify(wanted.map(asText).sort());
    } else if (toNumber(answer) !== null && toNumber(expected) !== null) {
      result = toNumber(answer) === toNumber(expected);
    } else {
      result = asText(answer) === asText(expected);
    }
    return op === "equals" ? result : !result;
  }

  if (op === "contains") {
    return Array.isArray(answer) ? answer.map(asText).includes(asText(expected)) : asText(answer).includes(asText(expected));
  }

  const a = toNumber(answer);
  const b = toNumber(expected);
  if (a === null || b === null) return false;
  return op === "greater_than" ? a > b : a < b;
}

/** Id of the question after `questions[index]` (or END) given the answers so far. */
export function nextTarget(questions: Question[], index: number, answers: Answers): string {
  const q = questions[index];
  const fallback = index + 1 < questions.length ? questions[index + 1].id : END;
  // Stale or non-forward targets fall back to the next question, never a loop.
  const clamp = (target?: string | null) => {
    if (target === END) return END;
    const at = questions.findIndex((x) => x.id === target);
    return at > index ? questions[at].id : fallback;
  };

  for (const rule of q.logic?.rules ?? []) {
    if (ruleMatches(rule.op, rule.value, answers[q.id])) return clamp(rule.goto);
  }
  return q.logic?.default_goto ? clamp(q.logic.default_goto) : fallback;
}

/**
 * Drop logic rules that can no longer be honoured after questions are reordered or deleted: a jump
 * is valid only to "end" or to a question later in the form. Mirrors the server's pruning
 * (backend/app/services/question_service.py) so what the builder shows is what gets saved.
 */
export function pruneLogic<T extends { id: string; logic: QuestionLogic }>(questions: T[]): T[] {
  const order = new Map(questions.map((q, i) => [q.id, i]));
  const valid = (target: string | null | undefined, position: number) =>
    target === END || (target != null && (order.get(target) ?? -1) > position);

  return questions.map((q, i) => {
    const rules = (q.logic.rules ?? []).filter((r) => valid(r.goto, i));
    const fallback = valid(q.logic.default_goto, i) ? (q.logic.default_goto as string) : null;
    const next: QuestionLogic = rules.length || fallback ? { rules, default_goto: fallback } : {};
    const unchanged =
      (q.logic.rules ?? []).length === rules.length && (q.logic.default_goto ?? null) === fallback;
    return unchanged ? q : { ...q, logic: next };
  });
}

/** Ordered ids of the questions this respondent is shown, given their answers. */
export function resolvePath(questions: Question[], answers: Answers): string[] {
  const path: string[] = [];
  const indexOf = new Map(questions.map((q, i) => [q.id, i]));
  let index: number | null = questions.length ? 0 : null;
  while (index !== null) {
    path.push(questions[index].id);
    const target = nextTarget(questions, index, answers);
    index = target === END ? null : (indexOf.get(target) ?? null);
  }
  return path;
}
