"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { CompletionStats } from "@/components/results/CompletionStats";
import { QuestionSummaryCard } from "@/components/results/QuestionSummaryCard";
import { ResponseDrawer } from "@/components/results/ResponseDrawer";
import { ResponsesTable, type StatusFilter } from "@/components/results/ResponsesTable";
import { ResultsHeader } from "@/components/results/ResultsHeader";
import { ApiError, forms as formsApi, results as resultsApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Form, FormSummary, ResponseList, ResponseRecord } from "@/lib/types";

type Tab = "summary" | "responses";
const PAGE_SIZE = 20;
const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");

export default function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [form, setForm] = useState<Form | null>(null);
  const [summary, setSummary] = useState<FormSummary | null>(null);
  const [list, setList] = useState<ResponseList | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("summary");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ResponseRecord | null>(null);
  const [toDelete, setToDelete] = useState<ResponseRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const [f, s] = await Promise.all([formsApi.get(id), resultsApi.summary(id)]);
      setForm(f);
      setSummary(s);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? "This form doesn't exist." : errorText(e));
    }
  }, [id]);

  const loadList = useCallback(async () => {
    setListLoading(true);
    try {
      setList(await resultsApi.list(id, { status: filter === "all" ? undefined : filter, page, pageSize: PAGE_SIZE }));
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setListLoading(false);
    }
  }, [id, filter, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: state is set once the request resolves
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: state is set once the request resolves
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (form) document.title = `Results · ${form.title} · Typeform Builder`;
  }, [form]);

  async function deleteResponse(response: ResponseRecord) {
    setDeleting(true);
    try {
      await resultsApi.remove(id, response.id);
      toast.success("Response deleted");
      setToDelete(null);
      setOpen(null);
      await Promise.all([loadOverview(), loadList()]);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setDeleting(false);
    }
  }

  if (error) {
    return (
      <main className="grid h-dvh place-items-center px-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">{error}</h1>
          <div className="mt-5 flex justify-center gap-2">
            <Link href="/forms">
              <Button variant="secondary">Back to my forms</Button>
            </Link>
            <Button onClick={() => void loadOverview()}>Try again</Button>
          </div>
        </div>
      </main>
    );
  }

  if (!form || !summary) {
    return <div className="h-dvh animate-pulse bg-surface-2" aria-busy="true" />;
  }

  return (
    <div className="min-h-dvh bg-bg">
      <ResultsHeader
        formId={id}
        title={form.title}
        actions={
          summary.total_responses > 0 ? (
            <a
              href={resultsApi.csvUrl(id, tab === "responses" && filter !== "all" ? filter : undefined)}
              title={
                tab === "responses" && filter !== "all"
                  ? `Download the ${filter} responses as a CSV file`
                  : "Download all responses as a CSV file"
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-sm font-medium transition hover:bg-surface-2"
            >
              <Download size={15} /> Export CSV
            </a>
          ) : null
        }
      />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div role="tablist" className="mb-6 flex gap-1 border-b border-border">
          {(
            [
              ["summary", "Summary"],
              ["responses", "Responses"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "relative px-4 py-2.5 text-sm font-medium transition",
                tab === value ? "text-text" : "text-muted hover:text-text",
              )}
            >
              {label}
              {tab === value && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-text" />}
            </button>
          ))}
        </div>

        {tab === "summary" &&
          (summary.total_responses === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong p-14 text-center">
              <h2 className="text-lg font-semibold">No responses yet</h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                {form.status === "published"
                  ? "Share your form's link to start collecting answers."
                  : "Publish your form to start collecting answers."}
              </p>
              <Link href={`/forms/${id}/edit`}>
                <Button className="mt-6">{form.status === "published" ? "Get the link" : "Go to the builder"}</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <CompletionStats summary={summary} />
              <div className="space-y-4">
                {summary.questions.map((q, i) => (
                  <QuestionSummaryCard key={q.id} summary={q} index={i} totalResponses={summary.total_responses} />
                ))}
              </div>
            </div>
          ))}

        {tab === "responses" && (
          <ResponsesTable
            questions={form.questions}
            data={list}
            loading={listLoading}
            filter={filter}
            onFilter={(f) => {
              setFilter(f);
              setPage(1);
            }}
            onPage={setPage}
            onOpen={setOpen}
          />
        )}
      </main>

      <ResponseDrawer response={open} questions={form.questions} onClose={() => setOpen(null)} onDelete={setToDelete} />
      <ConfirmModal
        open={!!toDelete}
        title="Delete this response?"
        confirmLabel="Delete response"
        danger
        loading={deleting}
        onConfirm={() => toDelete && void deleteResponse(toDelete)}
        onClose={() => setToDelete(null)}
      >
        The response and any files uploaded with it will be permanently deleted. This can&apos;t be undone.
      </ConfirmModal>
    </div>
  );
}
