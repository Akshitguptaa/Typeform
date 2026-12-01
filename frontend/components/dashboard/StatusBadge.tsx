import { cn } from "@/lib/cn";
import type { FormStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: FormStatus }) {
  const published = status === "published";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        published ? "bg-success/15 text-success" : "bg-surface-3 text-muted",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", published ? "bg-success" : "bg-muted")} />
      {published ? "Published" : "Draft"}
    </span>
  );
}
