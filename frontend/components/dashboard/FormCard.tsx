"use client";

import { BarChart3, Copy, ExternalLink, Link2, MoreHorizontal, Pencil, Trash2, Upload, EyeOff, PenLine } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { timeAgo } from "@/lib/format";
import { fontFamily, resolveTheme } from "@/lib/theme";
import type { FormListItem } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

export interface FormActions {
  onRename: (form: FormListItem) => void;
  onDuplicate: (form: FormListItem) => void;
  onDelete: (form: FormListItem) => void;
  onTogglePublish: (form: FormListItem) => void;
  onCopyLink: (form: FormListItem) => void;
}

/** Themed mini-preview of the form: its background, font and colours. */
function Thumbnail({ form }: { form: FormListItem }) {
  const t = resolveTheme(form.theme);
  return (
    <div
      className="relative flex h-36 items-center justify-center overflow-hidden rounded-t-xl px-6 text-center"
      style={{
        background: t.background_color,
        color: t.question_color,
        fontFamily: fontFamily(t.font),
      }}
    >
      <span className="line-clamp-3 text-lg leading-snug font-medium">{form.title}</span>
      <span
        className="absolute bottom-3 left-4 h-1.5 w-12 rounded-full"
        style={{ background: t.answer_color, opacity: 0.85 }}
      />
      <span
        className="absolute right-4 bottom-2.5 rounded-[3px] px-2 py-0.5 text-[10px] font-semibold"
        style={{ background: t.button_color, color: t.button_text_color }}
      >
        OK
      </span>
    </div>
  );
}

export function FormCard({ form, actions }: { form: FormListItem; actions: FormActions }) {
  const router = useRouter();
  const published = form.status === "published";
  return (
    <article className="group relative rounded-xl border border-border bg-surface transition hover:border-border-strong hover:shadow-lg">
      <Link href={`/forms/${form.id}/edit`} className="block rounded-xl" aria-label={`Open ${form.title}`}>
        <Thumbnail form={form} />
        <div className="border-t border-border p-4">
          <h3 className="truncate pr-8 font-medium">{form.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <StatusBadge status={form.status} />
            <span>
              {form.response_count} {form.response_count === 1 ? "response" : "responses"}
            </span>
            <span aria-hidden="true">·</span>
            <span>Updated {timeAgo(form.updated_at)}</span>
          </div>
        </div>
      </Link>

      <div className="absolute right-3 bottom-3">
        <DropdownMenu
          trigger={({ toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-label={`Actions for ${form.title}`}
              className="grid h-8 w-8 place-items-center rounded-md text-muted transition hover:bg-surface-2 hover:text-text"
            >
              <MoreHorizontal size={18} />
            </button>
          )}
          items={[
            { label: "Edit", icon: <Pencil size={16} />, onSelect: () => router.push(`/forms/${form.id}/edit`) },
            { label: "Results", icon: <BarChart3 size={16} />, onSelect: () => router.push(`/forms/${form.id}/results`) },
            "separator",
            ...(published
              ? [
                  { label: "Copy link", icon: <Link2 size={16} />, onSelect: () => actions.onCopyLink(form) },
                  { label: "Open public form", icon: <ExternalLink size={16} />, onSelect: () => window.open(`/f/${form.slug}`, "_blank") },
                  { label: "Unpublish", icon: <EyeOff size={16} />, onSelect: () => actions.onTogglePublish(form) },
                ]
              : [{ label: "Publish", icon: <Upload size={16} />, onSelect: () => actions.onTogglePublish(form) }]),
            "separator",
            { label: "Rename", icon: <PenLine size={16} />, onSelect: () => actions.onRename(form) },
            { label: "Duplicate", icon: <Copy size={16} />, onSelect: () => actions.onDuplicate(form) },
            { label: "Delete", icon: <Trash2 size={16} />, danger: true, onSelect: () => actions.onDelete(form) },
          ]}
        />
      </div>
    </article>
  );
}
