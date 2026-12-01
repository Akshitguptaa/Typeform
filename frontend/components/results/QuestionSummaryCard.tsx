import { typeMeta } from "@/lib/questionTypes";
import type { CountBucket, QuestionSummary } from "@/lib/types";

/** Horizontal bar list: label, proportional bar, count and share. */
function Bars({ buckets, total }: { buckets: CountBucket[]; total: number }) {
  const max = Math.max(...buckets.map((b) => b.count), 1);
  return (
    <ul className="space-y-2.5">
      {buckets.map((b) => (
        <li key={b.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{b.label}</span>
            <span className="shrink-0 text-muted tabular-nums">
              {b.count} <span className="text-xs">({total ? Math.round((b.count / total) * 100) : 0}%)</span>
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(b.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="rounded-lg bg-surface-2 px-4 py-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-0.5 text-xl font-semibold tabular-nums">{value ?? "–"}</div>
    </div>
  );
}

function SummaryBody({ q }: { q: QuestionSummary }) {
  if (q.answered === 0) return <p className="text-sm text-muted">No answers yet.</p>;

  switch (q.type) {
    case "multiple_choice":
    case "dropdown":
      return <Bars buckets={q.choices ?? []} total={q.answered} />;

    case "yes_no":
      return (
        <Bars
          buckets={[
            { label: "Yes", count: q.yes ?? 0 },
            { label: "No", count: q.no ?? 0 },
          ]}
          total={q.answered}
        />
      );

    case "rating":
      return (
        <div className="space-y-4">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{q.average}</span>
            <span className="text-sm text-muted">average out of {q.rating_max}</span>
          </div>
          <Bars buckets={q.distribution ?? []} total={q.answered} />
        </div>
      );

    case "number":
      return (
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Lowest" value={q.min} />
          <Stat label="Average" value={q.average} />
          <Stat label="Highest" value={q.max} />
        </div>
      );

    case "file_upload":
      return <p className="text-sm">{q.answered} {q.answered === 1 ? "file" : "files"} uploaded. Open a response to download.</p>;

    default:
      return (
        <ul className="space-y-2">
          {(q.samples ?? []).map((s, i) => (
            <li key={i} className="truncate rounded-md bg-surface-2 px-3 py-2 text-sm">
              {s}
            </li>
          ))}
          {q.answered > (q.samples?.length ?? 0) && (
            <li className="text-xs text-muted">Showing the latest {q.samples?.length} of {q.answered} answers. See Responses for all.</li>
          )}
        </ul>
      );
  }
}

/** One question's aggregate: counts for choices, average for ratings, samples for text. */
export function QuestionSummaryCard({ summary, index, totalResponses }: { summary: QuestionSummary; index: number; totalResponses: number }) {
  const meta = typeMeta(summary.type);
  const Icon = meta.icon;
  return (
    <article className="rounded-xl border border-border bg-surface p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-white" style={{ background: meta.color }}>
          <Icon size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-medium break-words">
            <span className="mr-1.5 text-muted">{index + 1}.</span>
            {summary.title || "Untitled question"}
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {meta.label} · {summary.answered} of {totalResponses} answered
            {summary.required && " · required"}
          </p>
        </div>
      </header>
      <SummaryBody q={summary} />
    </article>
  );
}
