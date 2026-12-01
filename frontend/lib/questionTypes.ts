/**
 * Question-type registry: the single place that describes each question type's label, icon,
 * defaults and capabilities. The builder (picker, settings panel) and the player read from here,
 * so adding a type means adding one entry (plus its input component in components/player).
 */
import {
  AlignLeft,
  ChevronDown,
  Hash,
  ListChecks,
  Mail,
  Star,
  ThumbsUp,
  Type,
  Upload,
  type LucideIcon,
} from "lucide-react";
import type { QuestionDraft, QuestionProperties, QuestionType } from "./types";

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Tile colour used in the picker and question list (Typeform colours each type). */
  color: string;
  hasChoices: boolean;
  /** Which logic operators make sense for this type (first is the default). */
  logicOps: Array<"equals" | "not_equals" | "contains" | "greater_than" | "less_than" | "is_answered" | "is_not_answered">;
  defaultProperties: () => QuestionProperties;
}

export const QUESTION_TYPES: QuestionTypeMeta[] = [
  {
    type: "short_text",
    label: "Short Text",
    description: "A single line of text",
    icon: Type,
    color: "#E8618C",
    hasChoices: false,
    logicOps: ["is_answered", "equals", "not_equals", "contains", "is_not_answered"],
    defaultProperties: () => ({ placeholder: "" }),
  },
  {
    type: "long_text",
    label: "Long Text",
    description: "A longer, multi-line answer",
    icon: AlignLeft,
    color: "#D9822B",
    hasChoices: false,
    logicOps: ["is_answered", "contains", "is_not_answered"],
    defaultProperties: () => ({ placeholder: "" }),
  },
  {
    type: "multiple_choice",
    label: "Multiple Choice",
    description: "Pick one or several options",
    icon: ListChecks,
    color: "#4F7DF3",
    hasChoices: true,
    logicOps: ["equals", "not_equals", "contains", "is_answered", "is_not_answered"],
    defaultProperties: () => ({ choices: ["Choice 1", "Choice 2", "Choice 3"], allow_multiple: false }),
  },
  {
    type: "dropdown",
    label: "Dropdown",
    description: "Choose from a list",
    icon: ChevronDown,
    color: "#7A5AF8",
    hasChoices: true,
    logicOps: ["equals", "not_equals", "is_answered", "is_not_answered"],
    defaultProperties: () => ({ choices: ["Choice 1", "Choice 2", "Choice 3"] }),
  },
  {
    type: "email",
    label: "Email",
    description: "Collect a valid email address",
    icon: Mail,
    color: "#1FA37A",
    hasChoices: false,
    logicOps: ["is_answered", "equals", "contains", "is_not_answered"],
    defaultProperties: () => ({ placeholder: "name@example.com" }),
  },
  {
    type: "number",
    label: "Number",
    description: "Numeric input with optional limits",
    icon: Hash,
    color: "#C2513F",
    hasChoices: false,
    logicOps: ["greater_than", "less_than", "equals", "not_equals", "is_answered", "is_not_answered"],
    defaultProperties: () => ({ placeholder: "", min: null, max: null }),
  },
  {
    type: "yes_no",
    label: "Yes/No",
    description: "A simple yes or no",
    icon: ThumbsUp,
    color: "#2F9DB5",
    hasChoices: false,
    logicOps: ["equals", "not_equals", "is_answered", "is_not_answered"],
    defaultProperties: () => ({}),
  },
  {
    type: "rating",
    label: "Rating",
    description: "Score from 1 to 10 stars",
    icon: Star,
    color: "#E0A100",
    hasChoices: false,
    logicOps: ["greater_than", "less_than", "equals", "not_equals", "is_answered", "is_not_answered"],
    defaultProperties: () => ({ rating_max: 5 }),
  },
  {
    type: "file_upload",
    label: "File Upload",
    description: "Let people attach a file",
    icon: Upload,
    color: "#6B7280",
    hasChoices: false,
    logicOps: ["is_answered", "is_not_answered"],
    defaultProperties: () => ({ max_size_mb: 10, allowed_extensions: [] }),
  },
];

/** Max options per choice question (A-Z keyboard shortcuts; the server enforces the same). */
export const MAX_CHOICES = 26;

const BY_TYPE =Object.fromEntries(QUESTION_TYPES.map((t) => [t.type, t])) as Record<QuestionType, QuestionTypeMeta>;

export const typeMeta = (type: QuestionType): QuestionTypeMeta => BY_TYPE[type];

/** Short random id, safe for the backend's 16-char id column. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
}

export function newQuestion(type: QuestionType): QuestionDraft {
  return {
    id: newId(),
    type,
    title: "",
    description: "",
    required: false,
    properties: typeMeta(type).defaultProperties(),
    logic: {},
  };
}
