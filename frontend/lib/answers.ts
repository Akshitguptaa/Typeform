import { assetUrl } from "./api";
import type { AnswerValue, FileAnswer, Question } from "./types";

export const isFileAnswer = (value: AnswerValue | undefined): value is FileAnswer =>
  typeof value === "object" && value !== null && !Array.isArray(value) && "id" in value;

/** Download url for an uploaded file answer. */
export const fileUrl = (file: FileAnswer) => assetUrl(`/api/uploads/${file.id}`);

/** Plain-text rendering of an answer for tables and previews. */
export function formatAnswer(question: Pick<Question, "type">, value: AnswerValue | undefined): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ");
  if (isFileAnswer(value)) return value.name;
  if (question.type === "rating") return `${value} ${value === 1 ? "star" : "stars"}`;
  return String(value);
}
