"use client";

/**
 * State machine for the one-question-at-a-time flow.
 *
 * - Navigation follows the form's branching logic (lib/logic.ts); a history stack makes "back"
 *   retrace the path the respondent actually took.
 * - In live mode a partial response is created on the first interaction and answers are saved
 *   each time the respondent advances (so abandoned forms show up in Results as partial).
 * - In preview mode (the builder) nothing touches the network.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, publicApi } from "@/lib/api";
import { END, nextTarget, resolvePath } from "@/lib/logic";
import { checkAnswer } from "@/lib/validation";
import type { AnswerValue, Answers, FileAnswer, Question, ThankYouScreen, Theme, WelcomeScreen } from "@/lib/types";

export interface PlayerForm {
  title: string;
  welcome: Partial<WelcomeScreen>;
  thank_you: Partial<ThankYouScreen>;
  theme: Partial<Theme>;
  questions: Question[];
}

export type Stage = "welcome" | "question" | "done";

interface Options {
  form: PlayerForm;
  slug?: string;
  preview?: boolean;
}

const AUTO_ADVANCE_MS = 380;

export function usePlayer({ form, slug, preview = false }: Options) {
  const { questions } = form;
  const hasWelcome = !!form.welcome?.enabled;

  const [stage, setStage] = useState<Stage>(hasWelcome ? "welcome" : "question");
  const [currentId, setCurrentId] = useState<string | undefined>(questions[0]?.id);
  const [history, setHistory] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [direction, setDirection] = useState<1 | -1>(1);
  const [shake, setShake] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Refs mirror state so callbacks scheduled with setTimeout (auto-advance) never read stale values.
  const answersRef = useRef<Answers>({});
  const currentRef = useRef<string | undefined>(currentId);
  const stageRef = useRef<Stage>(stage);
  const historyRef = useRef<string[]>([]);
  const busyRef = useRef(false);
  // Mirror state into refs after each commit so timer callbacks read fresh values.
  useEffect(() => {
    currentRef.current = currentId;
    stageRef.current = stage;
    historyRef.current = history;
  });

  const responseId = useRef<Promise<string> | null>(null);
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());

  const current = questions.find((q) => q.id === currentId);
  const currentIndex = questions.findIndex((q) => q.id === currentId);

  /** Lazily create the partial response on first interaction (not on every page view). */
  const ensureResponse = useCallback((): Promise<string> => {
    if (!responseId.current) {
      responseId.current = preview || !slug ? Promise.resolve("preview") : publicApi.start(slug).then((r) => r.id);
      responseId.current.catch(() => (responseId.current = null)); // allow a retry if it failed
    }
    return responseId.current;
  }, [preview, slug]);

  /** Autosave in order; failures are non-fatal (submit re-validates everything). */
  const savePartial = useCallback(
    (lastQuestionId?: string) => {
      if (preview || !slug) return;
      const snapshot = { ...answersRef.current };
      saveQueue.current = saveQueue.current.then(async () => {
        try {
          await publicApi.save(slug, await ensureResponse(), snapshot, lastQuestionId);
        } catch {
          /* ignore: the final submit carries all answers */
        }
      });
    },
    [preview, slug, ensureResponse],
  );

  const setAnswer = useCallback(
    (questionId: string, value: AnswerValue) => {
      answersRef.current = { ...answersRef.current, [questionId]: value };
      setAnswers(answersRef.current);
      setErrors((prev) => {
        if (!prev[questionId]) return prev;
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
      void ensureResponse().catch(() => undefined);
    },
    [ensureResponse],
  );

  const submit = useCallback(async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (!preview && slug) {
        await saveQueue.current;
        await publicApi.submit(slug, await ensureResponse(), answersRef.current);
      }
      setDirection(1);
      setStage("done");
    } catch (e) {
      const apiErrors = e instanceof ApiError ? e.errors : {};
      const path = resolvePath(questions, answersRef.current);
      const firstBad = path.find((id) => apiErrors[id]);
      if (firstBad) {
        // Server disagrees with an answer: take the respondent back to that question.
        setErrors(apiErrors);
        setDirection(-1);
        setHistory(path.slice(0, path.indexOf(firstBad)));
        setCurrentId(firstBad);
        setShake((s) => s + 1);
      } else {
        setSubmitError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
      busyRef.current = false;
    }
  }, [preview, slug, ensureResponse, questions]);

  /** Validate the current question, then move on (or submit if the path ends here). */
  const advance = useCallback(() => {
    const id = currentRef.current;
    if (stageRef.current !== "question" || !id || busyRef.current) return;
    const index = questions.findIndex((q) => q.id === id);
    const question = questions[index];
    const message = checkAnswer(question, answersRef.current[id]);
    if (message) {
      setErrors((prev) => ({ ...prev, [id]: message }));
      setShake((s) => s + 1);
      return;
    }
    const target = nextTarget(questions, index, answersRef.current);
    if (target === END) {
      busyRef.current = true;
      void submit();
      return;
    }
    setErrors({});
    setDirection(1);
    setHistory((h) => [...h, id]);
    setCurrentId(target);
    savePartial(target);
  }, [questions, submit, savePartial]);

  const back = useCallback(() => {
    const h = historyRef.current;
    if (stageRef.current !== "question" || h.length === 0) return;
    setDirection(-1);
    setErrors({});
    setSubmitError(null);
    setCurrentId(h[h.length - 1]);
    setHistory(h.slice(0, -1));
  }, []);

  const start = useCallback(() => {
    setDirection(1);
    setStage("question");
    void ensureResponse().catch(() => undefined);
  }, [ensureResponse]);

  /** For single-choice style inputs: record the answer, then advance after a short beat. */
  const answerAndAdvance = useCallback(
    (questionId: string, value: AnswerValue) => {
      setAnswer(questionId, value);
      window.setTimeout(() => {
        if (currentRef.current === questionId) advance();
      }, AUTO_ADVANCE_MS);
    },
    [setAnswer, advance],
  );

  const uploadFile = useCallback(
    async (questionId: string, file: File): Promise<FileAnswer> => {
      if (preview || !slug) return { id: `preview-${file.name}`, name: file.name, size: file.size, mime: file.type };
      const res = await publicApi.upload(slug, questionId, file);
      return { id: res.id, name: res.name, size: res.size, mime: res.mime };
    },
    [preview, slug],
  );

  const restart = useCallback(() => {
    answersRef.current = {};
    setAnswers({});
    setErrors({});
    setHistory([]);
    setCurrentId(questions[0]?.id);
    setDirection(1);
    setSubmitError(null);
    setStage(hasWelcome ? "welcome" : "question");
    responseId.current = null; // a restart in preview is a fresh run
  }, [questions, hasWelcome]);

  // Progress is measured along the path the current answers imply (it can grow/shrink with branching).
  const path = useMemo(() => resolvePath(questions, answers), [questions, answers]);
  const position = Math.max(path.indexOf(currentId ?? ""), 0);
  const total = path.length;
  const answeredCount = stage === "done" ? total : position;
  const isLast = current ? nextTarget(questions, currentIndex, answers) === END : false;

  return {
    stage,
    current,
    number: position + 1,
    total,
    answeredCount,
    percent: total ? Math.round((answeredCount / total) * 100) : 0,
    isLast,
    answers,
    errors,
    direction,
    shake,
    submitting,
    submitError,
    canGoBack: history.length > 0,
    start,
    setAnswer,
    answerAndAdvance,
    advance,
    back,
    uploadFile,
    restart,
  };
}
