"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { LogicEditor } from "./LogicEditor";
import { SettingsPanel } from "./SettingsPanel";
import { THANKS_ID, WELCOME_ID, type Builder } from "./useBuilder";

type PanelTab = "question" | "logic";

const TABS: { id: PanelTab; label: string }[] = [
  { id: "question", label: "Settings" },
  { id: "logic", label: "Logic" },
];

/** Right-hand panel: tabbed settings for the selected item. */
export function RightPanel({ builder }: { builder: Builder }) {
  const [tab, setTab] = useState<PanelTab>("question");
  const question = builder.questions.find((q) => q.id === builder.selectedId);
  const isScreen = builder.selectedId === WELCOME_ID || builder.selectedId === THANKS_ID;
  const active = isScreen ? "question" : tab; // screens have no logic

  return (
    <div className="flex h-full flex-col">
      <div role="tablist" className="flex shrink-0 border-b border-border px-2">
        {TABS.map((t) => {
          const disabled = t.id === "logic" && !question;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active === t.id}
              disabled={disabled}
              onClick={() => setTab(t.id)}
              className={cn(
                "relative px-3 py-3 text-sm font-medium transition disabled:opacity-40",
                active === t.id ? "text-text" : "text-muted hover:text-text",
              )}
            >
              {t.label}
              {t.id === "logic" && question && (question.logic.rules?.length ?? 0) > 0 && (
                <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                  {question.logic.rules!.length}
                </span>
              )}
              {active === t.id && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-text" />}
            </button>
          );
        })}
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
        {active === "logic" && question ? <LogicEditor question={question} builder={builder} /> : <SettingsPanel builder={builder} />}
      </div>
    </div>
  );
}
