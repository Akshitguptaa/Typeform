"use client";

/**
 * Builder state + autosave.
 *
 * - Local state is the source of truth while editing. Saves are debounced, serialized (one in
 *   flight at a time, always sending the latest state) and never overwrite local edits with the
 *   server response (the server normalises, e.g. trims blank choices, which would fight typing).
 * - Question changes go to PUT /questions (ordered bulk upsert); title/screens/theme go to PATCH.
 */
import { arrayMove } from "@dnd-kit/sortable";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError, forms as formsApi } from "@/lib/api";
import { pruneLogic } from "@/lib/logic";
import { newId, newQuestion } from "@/lib/questionTypes";
import type { Form, Question, QuestionDraft, QuestionType, Theme, ThankYouScreen, WelcomeScreen } from "@/lib/types";

export const WELCOME_ID = "__welcome__";
export const THANKS_ID = "__thanks__";

export type SaveState = "saved" | "dirty" | "saving" | "error";
type MetaPatch = Partial<Pick<Form, "title" | "welcome" | "thank_you" | "theme">>;

const SAVE_DELAY_MS = 800;
/** Drop `position`: the builder keeps order in the array and the server re-derives positions. */
const toDraft = (q: Question): QuestionDraft => {
  const draft: Partial<Question> = { ...q };
  delete draft.position;
  return draft as QuestionDraft;
};

export function useBuilder(formId: string) {
  const [form, setForm] = useState<Form | null>(null);
  const [questions, setQuestionsState] = useState<QuestionDraft[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [loadError, setLoadError] = useState<string | null>(null);

  const formRef = useRef<Form | null>(null);
  const questionsRef = useRef<QuestionDraft[]>([]);
  const pendingMeta = useRef<MetaPatch>({});
  const dirtyQuestions = useRef(false);
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<number | undefined>(undefined);

  // ---- load ----------------------------------------------------------------------------------
  const load = useCallback(async () => {
    try {
      const loaded = await formsApi.get(formId);
      formRef.current = loaded;
      questionsRef.current = loaded.questions.map(toDraft);
      setForm(loaded);
      setQuestionsState(questionsRef.current);
      setSelectedId((prev) => prev || loaded.questions[0]?.id || (loaded.welcome.enabled ? WELCOME_ID : ""));
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof ApiError && e.status === 404 ? "This form doesn't exist." : "Couldn't load this form.");
    }
  }, [formId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: state is set once the request resolves
    void load();
  }, [load]);

  // ---- autosave ------------------------------------------------------------------------------
  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (inflight.current) await inflight.current;
    if (!dirtyQuestions.current && Object.keys(pendingMeta.current).length === 0) return;

    const run = (async () => {
      setSaveState("saving");
      let failedMeta: MetaPatch = {};
      try {
        // Loop: edits made while a request was in flight set the dirty flags again.
        while (dirtyQuestions.current || Object.keys(pendingMeta.current).length > 0) {
          if (dirtyQuestions.current) {
            dirtyQuestions.current = false;
            try {
              await formsApi.saveQuestions(formId, questionsRef.current);
            } catch (e) {
              dirtyQuestions.current = true;
              throw e;
            }
          }
          const meta = pendingMeta.current;
          if (Object.keys(meta).length > 0) {
            pendingMeta.current = {};
            failedMeta = meta;
            await formsApi.update(formId, meta);
            failedMeta = {};
          }
        }
        setSaveState("saved");
      } catch (e) {
        pendingMeta.current = { ...failedMeta, ...pendingMeta.current };
        setSaveState("error");
        toast.error(e instanceof ApiError ? e.message : "Couldn't save your changes.");
      }
    })();

    inflight.current = run;
    try {
      await run;
    } finally {
      inflight.current = null;
    }
  }, [formId]);

  const schedule = useCallback(() => {
    setSaveState((s) => (s === "saving" ? s : "dirty"));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
  }, [flush]);

  // Save on the way out, and warn if the tab is closed with unsaved edits.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyQuestions.current || Object.keys(pendingMeta.current).length > 0 || inflight.current) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flush();
    };
  }, [flush]);

  // ---- question operations -------------------------------------------------------------------
  const setQuestions = useCallback(
    (update: (prev: QuestionDraft[]) => QuestionDraft[]) => {
      const next = update(questionsRef.current);
      questionsRef.current = next;
      setQuestionsState(next);
      dirtyQuestions.current = true;
      schedule();
    },
    [schedule],
  );

  const updateQuestion = useCallback(
    (id: string, patch: Partial<QuestionDraft>) =>
      setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q))),
    [setQuestions],
  );

  const updateProperties = useCallback(
    (id: string, patch: Partial<QuestionDraft["properties"]>) =>
      setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, properties: { ...q.properties, ...patch } } : q))),
    [setQuestions],
  );

  const addQuestion = useCallback(
    (type: QuestionType) => {
      const created = newQuestion(type);
      const selectedIndex = questionsRef.current.findIndex((q) => q.id === selectedId);
      // Insert after the selected question, or at the end if a screen/nothing is selected.
      const at = selectedIndex >= 0 ? selectedIndex + 1 : questionsRef.current.length;
      setQuestions((prev) => pruneLogic([...prev.slice(0, at), created, ...prev.slice(at)]));
      setSelectedId(created.id);
    },
    [selectedId, setQuestions],
  );

  const duplicateQuestion = useCallback(
    (id: string) => {
      const index = questionsRef.current.findIndex((q) => q.id === id);
      if (index < 0) return;
      const source = questionsRef.current[index];
      const copy: QuestionDraft = { ...structuredClone(source), id: newId() };
      setQuestions((prev) => pruneLogic([...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)]));
      setSelectedId(copy.id);
    },
    [setQuestions],
  );

  const deleteQuestion = useCallback(
    (id: string) => {
      const index = questionsRef.current.findIndex((q) => q.id === id);
      if (index < 0) return;
      const remaining = questionsRef.current.filter((q) => q.id !== id);
      setQuestions((prev) => pruneLogic(prev.filter((q) => q.id !== id)));
      setSelectedId((cur) => (cur === id ? (remaining[Math.min(index, remaining.length - 1)]?.id ?? "") : cur));
    },
    [setQuestions],
  );

  const moveQuestion = useCallback(
    (fromIndex: number, toIndex: number) =>
      setQuestions((prev) => pruneLogic(arrayMove(prev, fromIndex, toIndex))),
    [setQuestions],
  );

  // ---- form-level operations -----------------------------------------------------------------
  const updateMeta = useCallback(
    (patch: MetaPatch) => {
      const current = formRef.current;
      if (!current) return;
      const next = { ...current, ...patch };
      formRef.current = next;
      setForm(next);
      pendingMeta.current = { ...pendingMeta.current, ...patch };
      schedule();
    },
    [schedule],
  );

  const updateTheme = useCallback(
    (patch: Partial<Theme>) => updateMeta({ theme: { ...formRef.current!.theme, ...patch } }),
    [updateMeta],
  );
  const updateWelcome = useCallback(
    (patch: Partial<WelcomeScreen>) => updateMeta({ welcome: { ...formRef.current!.welcome, ...patch } }),
    [updateMeta],
  );
  const updateThankYou = useCallback(
    (patch: Partial<ThankYouScreen>) => updateMeta({ thank_you: { ...formRef.current!.thank_you, ...patch } }),
    [updateMeta],
  );

  const setPublished = useCallback(
    async (published: boolean) => {
      await flush(); // publish exactly what the creator sees
      const result = await (published ? formsApi.publish(formId) : formsApi.unpublish(formId));
      const next = { ...formRef.current!, status: result.status, slug: result.slug, published_at: result.published_at };
      formRef.current = next;
      setForm(next);
      return next;
    },
    [flush, formId],
  );

  /** Questions in the shape the player expects (position = array index). */
  const previewQuestions = useMemo<Question[]>(() => questions.map((q, position) => ({ ...q, position })), [questions]);

  return {
    form,
    questions,
    previewQuestions,
    selectedId,
    setSelectedId,
    saveState,
    loadError,
    reload: load,
    flush,
    updateQuestion,
    updateProperties,
    addQuestion,
    duplicateQuestion,
    deleteQuestion,
    moveQuestion,
    updateMeta,
    updateTheme,
    updateWelcome,
    updateThankYou,
    setPublished,
  };
}

export type Builder = ReturnType<typeof useBuilder>;
