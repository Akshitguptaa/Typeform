"use client";

import { Check, Copy, ExternalLink, Globe, Lock, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Fields";
import { copyToClipboard, publicUrl } from "@/lib/links";

interface SharePanelProps {
  published: boolean;
  slug: string | null;
  busy: boolean;
  onSetPublished: (published: boolean) => void;
}

/** "Share" tab: publish state and the public link. */
export function SharePanel({ published, slug, busy, onSetPublished }: SharePanelProps) {
  const [copied, setCopied] = useState(false);
  const link = published && slug ? publicUrl(slug) : "";

  async function copy() {
    if (await copyToClipboard(link)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="thin-scroll flex-1 overflow-y-auto bg-surface-2 p-4 sm:p-8">
      <div className="mx-auto max-w-2xl space-y-5">
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-start gap-3">
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${published ? "bg-success/15 text-success" : "bg-surface-3 text-muted"}`}
            >
              {published ? <Globe size={20} /> : <Lock size={20} />}
            </span>
            <div className="flex-1">
              <h2 className="text-lg font-semibold">{published ? "Your form is live" : "Your form is a draft"}</h2>
              <p className="mt-1 text-sm text-muted">
                {published
                  ? "Anyone with the link can fill it in, no account needed. Changes you make here go live as they save."
                  : "Publish it to get a shareable link. Until then only you can see it."}
              </p>
            </div>
          </div>

          {published && link && (
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <TextField readOnly value={link} aria-label="Public form link" onFocus={(e) => e.currentTarget.select()} />
              <Button variant="secondary" onClick={copy} className="shrink-0">
                {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy link"}
              </Button>
              <a href={link} target="_blank" rel="noopener noreferrer" className="shrink-0">
                <Button variant="secondary" className="w-full">
                  <ExternalLink size={16} /> Open
                </Button>
              </a>
            </div>
          )}

          <div className="mt-5 border-t border-border pt-4">
            {published ? (
              <Button variant="secondary" loading={busy} onClick={() => onSetPublished(false)}>
                Unpublish
              </Button>
            ) : (
              <Button variant="accent" loading={busy} onClick={() => onSetPublished(true)}>
                Publish form
              </Button>
            )}
            {published && <p className="mt-2 text-xs text-muted">Unpublishing turns the link off immediately. Existing responses are kept.</p>}
          </div>
        </section>

        <section className="rounded-xl border border-dashed border-border-strong p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-3 text-muted">
              <Users size={20} />
            </span>
            <div>
              <h3 className="font-semibold">
                Collaborate with your team{" "}
                <span className="ml-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">Coming soon</span>
              </h3>
              <p className="mt-1 text-sm text-muted">Invite teammates to edit this form and view its results together.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
