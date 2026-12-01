"use client";

import { FileText, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { FormCard, type FormActions } from "@/components/dashboard/FormCard";
import { FormNameModal } from "@/components/dashboard/FormNameModal";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ApiError, forms as formsApi } from "@/lib/api";
import { copyToClipboard, publicUrl } from "@/lib/links";
import type { FormListItem } from "@/lib/types";

type Dialog =
  | { type: "create" }
  | { type: "rename"; form: FormListItem }
  | { type: "delete"; form: FormListItem }
  | null;

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");

export default function FormsPage() {
  const router = useRouter();
  const [forms, setForms] = useState<FormListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setForms(await formsApi.list());
      setLoadError(null);
    } catch (e) {
      setLoadError(errorText(e));
    }
  }, []);

  useEffect(() => {
    document.title = "My forms · Typeform Builder";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: state is set once the request resolves
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (forms ?? []).filter((f) => f.title.toLowerCase().includes(q));
  }, [forms, query]);

  const actions: FormActions = {
    onRename: (form) => setDialog({ type: "rename", form }),
    onDelete: (form) => setDialog({ type: "delete", form }),
    onDuplicate: async (form) => {
      try {
        await formsApi.duplicate(form.id);
        toast.success("Form duplicated");
        await load();
      } catch (e) {
        toast.error(errorText(e));
      }
    },
    onTogglePublish: async (form) => {
      try {
        if (form.status === "published") {
          await formsApi.unpublish(form.id);
          toast.success("Form unpublished. Its link no longer works.");
        } else {
          await formsApi.publish(form.id);
          toast.success("Form published");
        }
        await load();
      } catch (e) {
        toast.error(errorText(e));
      }
    },
    onCopyLink: async (form) => {
      const ok = form.slug ? await copyToClipboard(publicUrl(form.slug)) : false;
      if (ok) toast.success("Link copied to clipboard");
      else toast.error("Couldn't copy the link");
    },
  };

  async function createForm(name: string) {
    try {
      const form = await formsApi.create(name);
      router.push(`/forms/${form.id}/edit`);
    } catch (e) {
      toast.error(errorText(e));
    }
  }

  async function renameForm(form: FormListItem, name: string) {
    try {
      await formsApi.update(form.id, { title: name });
      setDialog(null);
      toast.success("Form renamed");
      await load();
    } catch (e) {
      toast.error(errorText(e));
    }
  }

  async function deleteForm(form: FormListItem) {
    setDeleting(true);
    try {
      await formsApi.remove(form.id);
      setDialog(null);
      toast.success("Form deleted");
      await load();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-bg">
      <AppHeader>
        <Button onClick={() => setDialog({ type: "create" })}>
          <Plus size={16} /> Create form
        </Button>
      </AppHeader>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">My workspace</h1>
            <p className="mt-1 text-sm text-muted">
              {forms === null ? "Loading your forms..." : `${forms.length} ${forms.length === 1 ? "form" : "forms"}`}
            </p>
          </div>
          {forms && forms.length > 0 && (
            <div className="relative w-full sm:w-72">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search forms"
                aria-label="Search forms"
                className="h-10 w-full rounded-md border border-border-strong bg-surface pr-3 pl-9 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
              />
            </div>
          )}
        </div>

        <section className="mt-6" aria-live="polite">
          {loadError && (
            <div className="rounded-xl border border-border p-10 text-center">
              <p className="font-medium">Couldn&apos;t load your forms</p>
              <p className="mt-1 text-sm text-muted">{loadError}</p>
              <Button className="mt-5" onClick={() => void load()}>
                Try again
              </Button>
            </div>
          )}

          {!loadError && forms === null && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-60 animate-pulse rounded-xl bg-surface-2" />
              ))}
            </div>
          )}

          {!loadError && forms && forms.length === 0 && (
            <div className="rounded-xl border border-dashed border-border-strong p-14 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent">
                <FileText size={26} />
              </div>
              <h2 className="mt-4 text-lg font-semibold">Create your first form</h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                Build a conversational form, share the link and watch the responses roll in.
              </p>
              <Button className="mt-6" size="lg" onClick={() => setDialog({ type: "create" })}>
                <Plus size={18} /> Create form
              </Button>
            </div>
          )}

          {forms && forms.length > 0 && visible.length === 0 && (
            <p className="py-12 text-center text-muted">No forms match &ldquo;{query}&rdquo;.</p>
          )}

          {visible.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((form) => (
                <FormCard key={form.id} form={form} actions={actions} />
              ))}
            </div>
          )}
        </section>
      </main>

      <FormNameModal
        open={dialog?.type === "create"}
        title="Create a new form"
        initialName=""
        submitLabel="Create form"
        onSubmit={createForm}
        onClose={() => setDialog(null)}
      />
      <FormNameModal
        open={dialog?.type === "rename"}
        title="Rename form"
        initialName={dialog?.type === "rename" ? dialog.form.title : ""}
        submitLabel="Save"
        onSubmit={(name) => (dialog?.type === "rename" ? renameForm(dialog.form, name) : Promise.resolve())}
        onClose={() => setDialog(null)}
      />
      <ConfirmModal
        open={dialog?.type === "delete"}
        title="Delete this form?"
        confirmLabel="Delete form"
        danger
        loading={deleting}
        onConfirm={() => dialog?.type === "delete" && void deleteForm(dialog.form)}
        onClose={() => setDialog(null)}
      >
        {dialog?.type === "delete"
          ? `"${dialog.form.title}" and all of its ${dialog.form.response_count} responses will be permanently deleted. This can't be undone.`
          : ""}
      </ConfirmModal>
    </div>
  );
}
