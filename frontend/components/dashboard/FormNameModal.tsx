"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

interface FormNameModalProps {
  open: boolean;
  title: string;
  initialName: string;
  submitLabel: string;
  onSubmit: (name: string) => Promise<void>;
  onClose: () => void;
}

/** Name prompt used for both "Create form" and "Rename". */
export function FormNameModal({ open, title, initialName, submitLabel, onSubmit, onClose }: FormNameModalProps) {
  const [name, setName] = useState(initialName);
  const [loading, setLoading] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // Start from the current name each time the dialog opens (React's "adjust state while rendering" pattern).
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setName(initialName);
  }

  async function submit() {
    if (!name.trim() || loading) return;
    setLoading(true);
    try {
      await onSubmit(name.trim());
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading} disabled={!name.trim()}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <label htmlFor="form-name" className="mb-1.5 block text-sm font-medium">
        Form name
      </label>
      <input
        id="form-name"
        autoFocus
        value={name}
        maxLength={255}
        placeholder="e.g. Customer feedback"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void submit()}
        className="h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
    </Modal>
  );
}
