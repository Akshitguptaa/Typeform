/** Shared types. These mirror the FastAPI/Pydantic schemas in backend/app/schemas.py. */

export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating"
  | "file_upload";

export type LogicOp =
  | "equals"
  | "not_equals"
  | "contains"
  | "greater_than"
  | "less_than"
  | "is_answered"
  | "is_not_answered";

export interface LogicRule {
  op: LogicOp;
  value?: unknown;
  /** A question id, or the literal "end". */
  goto: string;
}

export interface QuestionLogic {
  rules?: LogicRule[];
  /** null/undefined means "continue to the next question in order". */
  default_goto?: string | null;
}

export interface QuestionProperties {
  placeholder?: string;
  min?: number | null;
  max?: number | null;
  choices?: string[];
  allow_multiple?: boolean;
  rating_max?: number;
  max_size_mb?: number;
  allowed_extensions?: string[];
}

export interface Question {
  id: string;
  position: number;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  properties: QuestionProperties;
  logic: QuestionLogic;
}

/** What the builder edits and saves: position is implied by array order. */
export type QuestionDraft = Omit<Question, "position">;

export interface Theme {
  mode: "light" | "dark";
  font: string;
  background_color: string;
  /** Url path of an uploaded background image (e.g. "/api/uploads/abc"), or null. */
  background_image: string | null;
  question_color: string;
  answer_color: string;
  button_color: string;
  button_text_color: string;
}

export interface WelcomeScreen {
  enabled: boolean;
  title: string;
  description: string;
  button_text: string;
}

export interface ThankYouScreen {
  title: string;
  description: string;
  button_text: string;
  button_url: string;
}

export type FormStatus = "draft" | "published";

export interface Form {
  id: string;
  title: string;
  status: FormStatus;
  slug: string | null;
  welcome: WelcomeScreen;
  thank_you: ThankYouScreen;
  theme: Theme;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  questions: Question[];
}

export interface FormListItem {
  id: string;
  title: string;
  status: FormStatus;
  slug: string | null;
  response_count: number;
  completed_count: number;
  question_count: number;
  theme: Partial<Theme>;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

/** What a respondent receives. */
export interface PublicForm {
  slug: string;
  title: string;
  welcome: WelcomeScreen;
  thank_you: ThankYouScreen;
  theme: Theme;
  questions: Question[];
}

export interface FileAnswer {
  id: string;
  name: string;
  size: number;
  mime: string;
}

export type AnswerValue = string | number | boolean | string[] | FileAnswer | null;
export type Answers = Record<string, AnswerValue>;

export interface ResponseRecord {
  id: string;
  status: "partial" | "completed";
  last_question_id: string | null;
  started_at: string;
  updated_at: string;
  submitted_at: string | null;
  answers: Answers;
}

export interface ResponseList {
  items: ResponseRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface UploadResult {
  id: string;
  name: string;
  size: number;
  mime: string;
  url: string;
}

export interface CountBucket {
  label: string;
  count: number;
}

export interface QuestionSummary {
  id: string;
  title: string;
  type: QuestionType;
  required: boolean;
  answered: number;
  /** Abandoned (partial) responses whose last seen question was this one. */
  dropped_here: number;
  choices?: CountBucket[];
  yes?: number;
  no?: number;
  rating_max?: number;
  distribution?: CountBucket[];
  average?: number | null;
  min?: number | null;
  max?: number | null;
  samples?: string[];
}

export interface FormSummary {
  total_responses: number;
  completed: number;
  partial: number;
  completion_rate: number;
  average_completion_seconds: number | null;
  questions: QuestionSummary[];
}
