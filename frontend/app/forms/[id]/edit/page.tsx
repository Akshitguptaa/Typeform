"use client";

import { Eye, Monitor, Smartphone } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { toast } from "sonner";
import { BuilderHeader, type BuilderTab } from "@/components/builder/BuilderHeader";
import { CanvasPreview } from "@/components/builder/CanvasPreview";
import { PreviewOverlay } from "@/components/builder/PreviewOverlay";
import { QuestionList } from "@/components/builder/QuestionList";
import { QuestionPicker } from "@/components/builder/QuestionPicker";
import { SettingsPanel } from "@/components/builder/SettingsPanel";
import { SharePanel } from "@/components/builder/SharePanel";
import { useBuilder } from "@/components/builder/useBuilder";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";

type Pane = "list" | "canvas" | "settings";

/** Placeholder for features the assignment lists as "coming soon". */
function ComingSoon({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid flex-1 place-items-center p-8 text-center">
      <div className="max-w-md">
        <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">Coming soon</span>
        <h2 className="mt-4 text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-muted">{children}</p>
      </div>
    </div>
  );
}

export default function BuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const builder = useBuilder(id);
  const { form, loadError } = builder;

  const [tab, setTab] = useState<BuilderTab>("create");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [pane, setPane] = useState<Pane>("canvas"); // below lg only one pane shows at a time
  const [previewing, setPreviewing] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function setPublished(published: boolean) {
    setPublishing(true);
    try {
      await builder.setPublished(published);
      if (published) {
        toast.success("Form published. Share the link below.");
        setTab("share");
      } else {
        toast.success("Form unpublished. Its link no longer works.");
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setPublishing(false);
    }
  }

  useEffect(() => {
    if (form) document.title = `${form.title || "Untitled form"} · Typeform Builder`;
  }, [form]);

  if (loadError) {
    return (
      <main className="grid h-dvh place-items-center px-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">{loadError}</h1>
          <div className="mt-5 flex justify-center gap-2">
            <Link href="/forms">
              <Button variant="secondary">Back to my forms</Button>
            </Link>
            <Button onClick={() => void builder.reload()}>Try again</Button>
          </div>
        </div>
      </main>
    );
  }

  if (!form) {
    return <div className="h-dvh animate-pulse bg-surface-2" aria-busy="true" />;
  }

  return (
    <div className="flex h-dvh flex-col bg-bg">
      <BuilderHeader
        formId={form.id}
        title={form.title}
        onTitleChange={(title) => builder.updateMeta({ title })}
        tab={tab}
        onTab={setTab}
        saveState={builder.saveState}
        onRetrySave={() => void builder.flush()}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPreviewing(true)}>
              <Eye size={15} /> <span className="hidden sm:inline">Preview</span>
            </Button>
            {form.status === "published" ? (
              <Button variant="secondary" size="sm" onClick={() => setTab("share")}>
                Share
              </Button>
            ) : (
              <Button variant="accent" size="sm" loading={publishing} onClick={() => void setPublished(true)}>
                Publish
              </Button>
            )}
          </>
        }
      />

      {tab === "share" && (
        <SharePanel
          published={form.status === "published"}
          slug={form.slug}
          busy={publishing}
          onSetPublished={(value) => void setPublished(value)}
        />
      )}

      {tab === "connect" && (
        <ComingSoon title="Integrations & webhooks">
          Send responses to your favourite tools and trigger webhooks. This isn&apos;t part of this build yet.
        </ComingSoon>
      )}

      {tab === "create" && (
        <>
          <div className="flex min-h-0 flex-1">
            <aside className={cn("w-full shrink-0 border-r border-border bg-surface lg:w-72", pane === "list" ? "block" : "hidden", "lg:block")}>
              <QuestionList builder={builder} onAdd={() => setPickerOpen(true)} />
            </aside>

            <main className={cn("min-w-0 flex-1 flex-col bg-surface-2", pane === "canvas" ? "flex" : "hidden", "lg:flex")}>
              <div className="flex items-center justify-center gap-1 border-b border-border bg-surface py-2">
                {(
                  [
                    ["desktop", Monitor, "Desktop"],
                    ["mobile", Smartphone, "Mobile"],
                  ] as const
                ).map(([value, Icon, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setDevice(value)}
                    aria-pressed={device === value}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
                      device === value ? "bg-surface-3 text-text" : "text-muted hover:bg-surface-2",
                    )}
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1">
                <CanvasPreview builder={builder} device={device} />
              </div>
            </main>

            <aside
              className={cn(
                "thin-scroll w-full shrink-0 overflow-y-auto border-l border-border bg-surface lg:w-80",
                pane === "settings" ? "block" : "hidden",
                "lg:block",
              )}
            >
              <SettingsPanel builder={builder} />
            </aside>
          </div>

          <nav className="flex shrink-0 border-t border-border bg-surface lg:hidden" aria-label="Builder panels">
            {(
              [
                ["list", "Questions"],
                ["canvas", "Preview"],
                ["settings", "Settings"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setPane(value)}
                aria-pressed={pane === value}
                className={cn("flex-1 py-3 text-sm font-medium", pane === value ? "text-accent" : "text-muted")}
              >
                {label}
              </button>
            ))}
          </nav>
        </>
      )}

      <QuestionPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={builder.addQuestion} />
      {previewing && <PreviewOverlay builder={builder} onClose={() => setPreviewing(false)} />}
    </div>
  );
}
