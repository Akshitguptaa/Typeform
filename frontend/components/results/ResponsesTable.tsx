"use client";

import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SelectField } from "@/components/ui/Fields";
import { cn } from "@/lib/cn";
import { formatAnswer } from "@/lib/answers";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { Question, ResponseList, ResponseRecord } from "@/lib/types";

export type StatusFilter = "all" | "completed" | "partial";

interface ResponsesTableProps {
  questions: Question[];
  data: ResponseList | null;
  loading: boolean;
  filter: StatusFilter;
  onFilter: (filter: StatusFilter) => void;
  onPage: (page: number) => void;
  onOpen: (response: ResponseRecord) => void;
}

function StatusPill({ status }: { status: ResponseRecord["status"] }) {
  const done = status === "completed";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        done ? "bg-success/15 text-success" : "bg-surface-3 text-muted",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", done ? "bg-success" : "bg-muted")} />
      {done ? "Completed" : "Partial"}
    </span>
  );
}

/** Paginated list of submissions. The first couple of answers act as a preview of each row. */
export function ResponsesTable({ questions, data, loading, filter, onFilter, onPage, onOpen }: ResponsesTableProps) {
  const previewQuestions = questions.slice(0, 3);
  const pages = data ? Math.max(Math.ceil(data.total / data.page_size), 1) : 1;

  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <h2 className="font-semibold">
          Responses <span className="ml-1 text-sm font-normal text-muted">{data ? data.total : ""}</span>
        </h2>
        <SelectField
          aria-label="Filter responses"
          value={filter}
          onChange={(e) => onFilter(e.target.value as StatusFilter)}
          className="h-9 w-auto"
        >
          <option value="all">All responses</option>
          <option value="completed">Completed</option>
          <option value="partial">Partial (abandoned)</option>
        </SelectField>
      </div>

      {data && data.items.length === 0 && !loading ? (
        <div className="px-6 py-16 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-muted">
            <Inbox size={22} />
          </span>
          <p className="mt-3 font-medium">{filter === "all" ? "No responses yet" : "No responses match this filter"}</p>
          <p className="mt-1 text-sm text-muted">
            {filter === "all" ? "Share your form's link and answers will show up here." : "Try a different filter."}
          </p>
        </div>
      ) : (
        <div className={cn("overflow-x-auto transition-opacity", loading && "opacity-50")}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th className="px-4 py-2.5 font-medium">Submitted</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                {previewQuestions.map((q, i) => (
                  <th key={q.id} className="max-w-48 truncate px-4 py-2.5 font-medium" title={q.title}>
                    {i + 1}. {q.title || "Untitled"}
                  </th>
                ))}
                <th className="px-4 py-2.5 text-right font-medium">Answered</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((r) => (
                <tr
                  key={r.id}
                  tabIndex={0}
                  onClick={() => onOpen(r)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen(r))}
                  className="cursor-pointer border-b border-border last:border-0 transition hover:bg-surface-2 focus-visible:bg-surface-2"
                >
                  <td className="px-4 py-3 whitespace-nowrap" title={formatDateTime(r.submitted_at ?? r.started_at)}>
                    {timeAgo(r.submitted_at ?? r.started_at)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={r.status} />
                  </td>
                  {previewQuestions.map((q) => (
                    <td key={q.id} className="max-w-48 truncate px-4 py-3 text-muted">
                      {formatAnswer(q, r.answers[q.id]) || "–"}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right text-muted tabular-nums">
                    {Object.keys(r.answers).length}/{questions.length}
                  </td>
                </tr>
              ))}
              {!data &&
                [0, 1, 2, 3].map((i) => (
                  <tr key={i}>
                    <td colSpan={4 + previewQuestions.length} className="px-4 py-3">
                      <div className="h-5 animate-pulse rounded bg-surface-2" />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > data.page_size && (
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
          <span className="text-muted">
            Page {data.page} of {pages}
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>
              <ChevronLeft size={15} /> Previous
            </Button>
            <Button variant="secondary" size="sm" disabled={data.page >= pages} onClick={() => onPage(data.page + 1)}>
              Next <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
