"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Download, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { fileUrl, formatAnswer, isFileAnswer } from "@/lib/answers";
import { formatBytes, formatDateTime, formatDuration } from "@/lib/format";
import type { Question, ResponseRecord } from "@/lib/types";

interface ResponseDrawerProps {
  response: ResponseRecord | null;
  questions: Question[];
  onClose: () => void;
  onDelete: (response: ResponseRecord) => void;
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{value}</dd>
    </div>
  );
}

/** Slide-over with one response in full: every question with its answer, plus timing and file downloads. */
export function ResponseDrawer({ response, questions, onClose, onDelete }: ResponseDrawerProps) {
  useEffect(() => {
    if (!response) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [response, onClose]);

  const duration =
    response?.submitted_at && response.started_at
      ? (new Date(response.submitted_at).getTime() - new Date(response.started_at).getTime()) / 1000
      : null;

  return (
    <AnimatePresence>
      {response && (
        <motion.div className="fixed inset-0 z-50 flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Response details"
            className="relative flex h-full w-full max-w-lg flex-col bg-surface shadow-2xl"
            initial={{ x: 48 }}
            animate={{ x: 0 }}
            exit={{ x: 48 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="font-semibold">Response</h2>
                <p className="text-xs text-muted">ID {response.id}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-text">
                <X size={18} />
              </button>
            </header>

            <div className="thin-scroll flex-1 overflow-y-auto px-5 py-5">
              <dl className="grid grid-cols-2 gap-4 rounded-lg bg-surface-2 p-4">
                <Meta label="Status" value={response.status === "completed" ? "Completed" : "Partial (abandoned)"} />
                <Meta label="Time to complete" value={response.status === "completed" ? formatDuration(duration) : "–"} />
                <Meta label="Started" value={formatDateTime(response.started_at)} />
                <Meta label="Submitted" value={formatDateTime(response.submitted_at)} />
              </dl>

              <ol className="mt-6 space-y-5">
                {questions.map((q, i) => {
                  const value = response.answers[q.id];
                  const file = isFileAnswer(value) ? value : null;
                  const stoppedHere = response.status === "partial" && response.last_question_id === q.id;
                  return (
                    <li key={q.id}>
                      <div className="text-sm text-muted">
                        {i + 1}. {q.title || "Untitled question"}
                      </div>
                      {file ? (
                        <a
                          href={fileUrl(file)}
                          className="mt-1.5 inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition hover:bg-surface-2"
                        >
                          <Download size={15} /> {file.name} <span className="text-xs font-normal text-muted">{formatBytes(file.size)}</span>
                        </a>
                      ) : (
                        <div className="mt-1 text-base break-words whitespace-pre-wrap">
                          {formatAnswer(q, value) || <span className="text-muted">No answer</span>}
                        </div>
                      )}
                      {stoppedHere && <div className="mt-1 text-xs font-medium text-danger">Respondent stopped here</div>}
                    </li>
                  );
                })}
              </ol>
            </div>

            <footer className="border-t border-border px-5 py-4">
              <Button variant="secondary" onClick={() => onDelete(response)}>
                <Trash2 size={15} /> Delete response
              </Button>
            </footer>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
