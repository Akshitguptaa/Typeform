/**
 * Client-side answer validation. Mirrors backend/app/services/validation.py (same rules and
 * messages) so respondents get instant feedback; the server remains the source of truth.
 */
import type { AnswerValue, Question } from "./types";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const MAX_SHORT_TEXT = 500;
export const MAX_LONG_TEXT = 10_000;
export const REQUIRED_MSG = "This field is required";

/** `false` and `0` are real answers (yes/no, number); only blank-ish values are empty. */
export function isEmpty(value: AnswerValue | undefined): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Type-check one non-empty answer. Returns an error message or null. */
export function validateValue(q: Pick<Question, "type" | "properties">, value: AnswerValue): string | null {
  const p = q.properties ?? {};
  switch (q.type) {
    case "short_text":
    case "long_text": {
      if (typeof value !== "string") return "Please enter text";
      const limit = q.type === "short_text" ? MAX_SHORT_TEXT : MAX_LONG_TEXT;
      return value.length > limit ? `Please keep this under ${limit} characters` : null;
    }
    case "email":
      return typeof value === "string" && EMAIL_RE.test(value.trim()) ? null : "Hmm... that email doesn't look right";
    case "number": {
      if (!isNumber(value)) return "Please enter a number";
      if (p.min != null && value < p.min) return `Please enter a number of at least ${p.min}`;
      if (p.max != null && value > p.max) return `Please enter a number no greater than ${p.max}`;
      return null;
    }
    case "yes_no":
      return typeof value === "boolean" ? null : "Please choose Yes or No";
    case "rating": {
      const top = p.rating_max ?? 5;
      return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= top
        ? null
        : `Please choose a rating between 1 and ${top}`;
    }
    case "dropdown":
      return typeof value === "string" && (p.choices ?? []).includes(value) ? null : "Please pick one of the options";
    case "multiple_choice": {
      const choices = p.choices ?? [];
      if (p.allow_multiple) {
        const ok =
          Array.isArray(value) &&
          value.every((v) => choices.includes(v)) &&
          new Set(value).size === value.length;
        return ok ? null : "Please pick from the available options";
      }
      return typeof value === "string" && choices.includes(value) ? null : "Please pick one of the options";
    }
    case "file_upload":
      return typeof value === "object" && value !== null && !Array.isArray(value) && "id" in value
        ? null
        : "Please upload a file";
  }
}

/** Full check for one question: required-ness first, then the type rules. */
export function checkAnswer(q: Question, value: AnswerValue | undefined): string | null {
  if (isEmpty(value)) return q.required ? REQUIRED_MSG : null;
  return validateValue(q, value as AnswerValue);
}
