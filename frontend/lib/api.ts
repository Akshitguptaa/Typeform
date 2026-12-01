/** Typed client for the FastAPI backend. Every network call in the app goes through here. */
import type {
  Answers,
  Form,
  FormListItem,
  FormSummary,
  PublicForm,
  QuestionDraft,
  ResponseList,
  ResponseRecord,
  UploadResult,
} from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

/** Turn a backend-relative path ("/api/uploads/x") into an absolute url. */
export const assetUrl = (path: string) => (path.startsWith("http") ? path : `${API_URL}${path}`);

export class ApiError extends Error {
  status: number;
  /** Per-question validation messages from a 422, keyed by question id. */
  errors: Record<string, string>;

  constructor(status: number, message: string, errors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: isForm || !init.body ? init.headers : { "Content-Type": "application/json", ...init.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let errors: Record<string, string> = {};
    try {
      const body = await res.json();
      const detail = body?.detail;
      if (typeof detail === "string") message = detail;
      else if (detail?.errors) {
        message = detail.message ?? message;
        errors = detail.errors;
      } else if (Array.isArray(detail) && detail[0]?.msg) message = detail[0].msg; // FastAPI validation
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, message, errors);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const forms = {
  list: () => request<FormListItem[]>("/api/forms"),
  create: (title = "Untitled form") => request<Form>("/api/forms", json("POST", { title })),
  get: (id: string) => request<Form>(`/api/forms/${id}`),
  update: (id: string, patch: Partial<Pick<Form, "title" | "welcome" | "thank_you" | "theme">>) =>
    request<Form>(`/api/forms/${id}`, json("PATCH", patch)),
  remove: (id: string) => request<void>(`/api/forms/${id}`, json("DELETE")),
  duplicate: (id: string) => request<Form>(`/api/forms/${id}/duplicate`, json("POST")),
  publish: (id: string) => request<Form>(`/api/forms/${id}/publish`, json("POST")),
  unpublish: (id: string) => request<Form>(`/api/forms/${id}/unpublish`, json("POST")),
  saveQuestions: (id: string, questions: QuestionDraft[]) =>
    request<Form>(`/api/forms/${id}/questions`, json("PUT", { questions })),
  uploadBackground: (id: string, file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<UploadResult>(`/api/forms/${id}/background`, { method: "POST", body });
  },
};

export const results = {
  list: (id: string, opts: { status?: "partial" | "completed"; page?: number; pageSize?: number } = {}) => {
    const q = new URLSearchParams();
    if (opts.status) q.set("status", opts.status);
    q.set("page", String(opts.page ?? 1));
    q.set("page_size", String(opts.pageSize ?? 25));
    return request<ResponseList>(`/api/forms/${id}/responses?${q}`);
  },
  get: (id: string, responseId: string) => request<ResponseRecord>(`/api/forms/${id}/responses/${responseId}`),
  remove: (id: string, responseId: string) =>
    request<void>(`/api/forms/${id}/responses/${responseId}`, json("DELETE")),
  summary: (id: string) => request<FormSummary>(`/api/forms/${id}/summary`),
  csvUrl: (id: string, status?: "partial" | "completed") =>
    `${API_URL}/api/forms/${id}/responses.csv${status ? `?status=${status}` : ""}`,
};

export const publicApi = {
  getForm: (slug: string) => request<PublicForm>(`/api/public/forms/${slug}`),
  start: (slug: string) => request<{ id: string }>(`/api/public/forms/${slug}/responses`, json("POST")),
  save: (slug: string, responseId: string, answers: Answers, lastQuestionId?: string) =>
    request<{ status: string }>(
      `/api/public/forms/${slug}/responses/${responseId}`,
      json("PATCH", { answers, last_question_id: lastQuestionId ?? null }),
    ),
  submit: (slug: string, responseId: string, answers: Answers) =>
    request<{ status: string }>(`/api/public/forms/${slug}/responses/${responseId}/submit`, json("POST", { answers })),
  upload: (slug: string, questionId: string, file: File) => {
    const body = new FormData();
    body.append("question_id", questionId);
    body.append("file", file);
    return request<UploadResult>(`/api/public/forms/${slug}/uploads`, { method: "POST", body });
  },
};
