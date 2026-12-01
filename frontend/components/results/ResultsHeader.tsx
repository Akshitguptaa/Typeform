import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

/** Header for the results page: back link, form name, section links, theme toggle. */
export function ResultsHeader({ formId, title, actions }: { formId: string; title: string; actions?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-surface px-3 sm:px-4">
      <Link
        href="/forms"
        aria-label="Back to my forms"
        className="grid h-9 w-9 place-items-center rounded-md text-muted transition hover:bg-surface-2 hover:text-text"
      >
        <ArrowLeft size={18} />
      </Link>
      <h1 className="max-w-40 truncate text-sm font-semibold sm:max-w-64">{title || "Untitled form"}</h1>

      <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label="Form sections">
        <Link
          href={`/forms/${formId}/edit`}
          className="rounded-md px-3.5 py-1.5 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-text"
        >
          Create
        </Link>
        <span aria-current="page" className="rounded-md bg-surface-3 px-3.5 py-1.5 text-sm font-medium">
          Results
        </span>
      </nav>

      <div className="ml-auto flex items-center gap-2 md:ml-0">
        {actions}
        <ThemeToggle />
      </div>
    </header>
  );
}
