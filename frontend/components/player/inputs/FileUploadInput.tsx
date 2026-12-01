"use client";

import { File as FileIcon, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { ApiError } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { tint } from "@/lib/theme";
import type { FileAnswer } from "@/lib/types";
import { ErrorBubble } from "../parts";
import type { InputProps } from "./types";

/** Drag-and-drop (or click) file picker that uploads immediately and keeps a reference in the answer. */
export function FileUploadInput({ question, value, onChange, uploadFile }: InputProps) {
  const { max_size_mb = 10, allowed_extensions = [] } = question.properties;
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const file = value && typeof value === "object" && !Array.isArray(value) ? (value as FileAnswer) : null;
  const accept = allowed_extensions.map((e) => `.${e}`).join(",");

  async function handle(picked: File | undefined) {
    if (!picked) return;
    setError(null);
    const ext = picked.name.split(".").pop()?.toLowerCase() ?? "";
    if (allowed_extensions.length && !allowed_extensions.includes(ext)) {
      setError(`Only these file types are allowed: ${allowed_extensions.join(", ")}`);
      return;
    }
    if (picked.size > max_size_mb * 1024 * 1024) {
      setError(`File is too large (limit ${max_size_mb} MB)`);
      return;
    }
    setUploading(true);
    try {
      onChange(await uploadFile(question.id, picked));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="max-w-[520px]">
      <input
        ref={inputRef}
        type="file"
        accept={accept || undefined}
        className="sr-only"
        tabIndex={-1}
        aria-label={question.title || "Upload a file"}
        onChange={(e) => void handle(e.target.files?.[0])}
      />

      {file ? (
        <div
          className="flex items-center gap-3 rounded-[4px] border px-4 py-3"
          style={{ borderColor: tint(50), background: tint(8), color: "var(--tf-answer)" }}
        >
          <FileIcon size={22} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium">{file.name}</div>
            <div className="text-[13px] opacity-70">{formatBytes(file.size)}</div>
          </div>
          <button
            type="button"
            aria-label="Remove file"
            onClick={() => onChange(null)}
            className="rounded p-1 transition hover:bg-black/10"
          >
            <X size={18} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handle(e.dataTransfer.files?.[0]);
          }}
          className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-[4px] border-2 border-dashed transition"
          style={{
            color: "var(--tf-answer)",
            borderColor: dragOver ? "var(--tf-answer)" : tint(50),
            background: dragOver ? tint(16) : tint(6),
          }}
        >
          {uploading ? <Spinner size={26} /> : <Upload size={26} />}
          <span className="text-[18px] font-medium">{uploading ? "Uploading..." : "Choose file or drag here"}</span>
          <span className="text-[13px] opacity-70">
            Size limit: {max_size_mb} MB
            {allowed_extensions.length > 0 && ` · ${allowed_extensions.join(", ")}`}
          </span>
        </button>
      )}

      {error && <ErrorBubble>{error}</ErrorBubble>}
    </div>
  );
}
