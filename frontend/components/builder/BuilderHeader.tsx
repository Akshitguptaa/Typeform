"use client";

import { AlertTriangle, ArrowLeft, Check, CloudUpload } from "lucide-react";
import Link from "next/link";
import { Spinner } from "@/components/ui/Spinner";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { cn } from "@/lib/cn";
import type { SaveState } from "./useBuilder";

export type BuilderTab = "create" | "connect" | "share";

const TABS: { id: BuilderTab | "results"; label: string }[] = [
  { id: "create", label: "Create" },
  { id: "connect", label: "Connect" },
  { id: "share", label: "Share" },
  { id: "results", label: "Results" },
];

function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === "saving")
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted">
        <Spinner size={13} /> Saving...
      </span>
    );
  if (state === "dirty")
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted">
        <CloudUpload size={14} /> Unsaved changes
      </span>
    );
  if (state === "error")
    return (
      <button type="button" onClick={onRetry} className="flex items-center gap-1.5 text-xs text-danger hover:underline">
        <AlertTriangle size={14} /> Couldn&apos;t save. Retry
      </button>
    );
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      <Check size={14} className="text-success" /> Saved
    </span>
  );
}

interface BuilderHeaderProps {
  formId: string;
  title: string;
  onTitleChange: (title: string) => void;
  tab: BuilderTab;
  onTab: (tab: BuilderTab) => void;
  saveState: SaveState;
  onRetrySave: () => void;
  /** Buttons shown on the right (Preview, Publish...). */
  actions?: React.ReactNode;
}

/** Top bar of the builder: back link, editable name, Create/Connect/Share/Results tabs, save status. */
export function BuilderHeader({ formId, title, onTitleChange, tab, onTab, saveState, onRetrySave, actions }: BuilderHeaderProps) {
  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-3 sm:px-4">
      <Link
        href="/forms"
        aria-label="Back to my forms"
        className="grid h-9 w-9 place-items-center rounded-md text-muted transition hover:bg-surface-2 hover:text-text"
      >
        <ArrowLeft size={18} />
      </Link>

      <input
        value={title}
        maxLength={255}
        onChange={(e) => onTitleChange(e.target.value)}
        aria-label="Form name"
        placeholder="Untitled form"
        className="h-9 w-32 min-w-0 rounded-md bg-transparent px-2 text-sm font-semibold outline-none hover:bg-surface-2 focus:bg-surface-2 focus:ring-2 focus:ring-accent/30 sm:w-56"
      />

      <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label="Form sections">
        {TABS.map((t) =>
          t.id === "results" ? (
            <Link
              key={t.id}
              href={`/forms/${formId}/results`}
              className="rounded-md px-3.5 py-1.5 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-text"
            >
              {t.label}
            </Link>
          ) : (
            <button
              key={t.id}
              type="button"
              onClick={() => onTab(t.id as BuilderTab)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-sm font-medium transition",
                tab === t.id ? "bg-surface-3 text-text" : "text-muted hover:bg-surface-2 hover:text-text",
              )}
            >
              {t.label}
            </button>
          ),
        )}
      </nav>

      <div className="ml-auto flex items-center gap-2 md:ml-0">
        <SaveIndicator state={saveState} onRetry={onRetrySave} />
        <ThemeToggle />
        {actions}
      </div>
    </header>
  );
}
