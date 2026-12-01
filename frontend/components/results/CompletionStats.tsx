import { formatDuration, percent } from "@/lib/format";
import type { FormSummary } from "@/lib/types";

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
    </div>
  );
}

/** Headline numbers plus the "where did people give up?" breakdown (from partial responses). */
export function CompletionStats({ summary }: { summary: FormSummary }) {
  const dropOff = summary.questions
    .map((q, i) => ({ number: i + 1, title: q.title || "Untitled question", count: q.dropped_here }))
    .filter((d) => d.count > 0);
  const maxDrop = Math.max(...dropOff.map((d) => d.count), 1);

  return (
    <section aria-label="Completion statistics" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Responses" value={summary.total_responses} hint="Started the form" />
        <StatCard label="Completed" value={summary.completed} hint={`${summary.partial} abandoned`} />
        <StatCard label="Completion rate" value={percent(summary.completion_rate)} hint="Completed of started" />
        <StatCard label="Average time" value={formatDuration(summary.average_completion_seconds)} hint="To complete" />
      </div>

      {dropOff.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="font-semibold">Where people stop</h2>
          <p className="mt-0.5 text-sm text-muted">Abandoned responses, by the last question they reached.</p>
          <ul className="mt-4 space-y-2.5">
            {dropOff.map((d) => (
              <li key={d.number}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="text-muted">{d.number}.</span> {d.title}
                  </span>
                  <span className="shrink-0 text-muted tabular-nums">
                    {d.count} {d.count === 1 ? "person" : "people"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full rounded-full bg-danger/70" style={{ width: `${(d.count / maxDrop) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
