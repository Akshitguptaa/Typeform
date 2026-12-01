"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Fields";
import { ApiError, forms as formsApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { DEFAULT_THEME, FONT_OPTIONS, THEME_PRESETS, contrastRatio, fontFamily, isHexColor, resolveTheme } from "@/lib/theme";
import type { Theme } from "@/lib/types";
import { Field } from "./Field";
import type { Builder } from "./useBuilder";

type ColorKey = "question_color" | "answer_color" | "button_color" | "button_text_color" | "background_color";

const COLOR_FIELDS: { key: ColorKey; label: string }[] = [
  { key: "question_color", label: "Questions" },
  { key: "answer_color", label: "Answers" },
  { key: "button_color", label: "Buttons" },
  { key: "button_text_color", label: "Button text" },
  { key: "background_color", label: "Background" },
];

/** Colour swatch + hex field. The hex field only commits valid #rrggbb values. */
function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        aria-label={`${label} colour`}
        value={isHexColor(value) ? value : "#000000"}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="h-9 w-9 shrink-0 cursor-pointer rounded-md border border-border-strong bg-transparent p-0.5"
      />
      <span className="flex-1 text-sm">{label}</span>
      <TextField
        aria-label={`${label} hex value`}
        value={shown}
        maxLength={7}
        spellCheck={false}
        className="h-9 w-24 font-mono text-xs uppercase"
        aria-invalid={draft !== null && !isHexColor(draft)}
        onChange={(e) => {
          const next = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
          setDraft(next);
          if (isHexColor(next)) onChange(next.toUpperCase());
        }}
        onBlur={() => setDraft(null)}
      />
    </div>
  );
}

/** Right panel > Design: form-wide theme (colours, font, background). Applies live to the canvas. */
export function DesignPanel({ builder }: { builder: Builder }) {
  const form = builder.form!;
  const theme = resolveTheme(form.theme);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const lowContrast =
    isHexColor(theme.question_color) && isHexColor(theme.background_color) && contrastRatio(theme.question_color, theme.background_color) < 3;
  const lowAnswerContrast =
    isHexColor(theme.answer_color) && isHexColor(theme.background_color) && contrastRatio(theme.answer_color, theme.background_color) < 3;

  async function uploadBackground(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const result = await formsApi.uploadBackground(form.id, file);
      builder.updateTheme({ background_image: result.url });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Couldn't upload that image.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <div className="space-y-6 p-4">
      <Field label="Themes">
        <div className="grid grid-cols-3 gap-2">
          {THEME_PRESETS.map((preset) => {
            const t = { ...DEFAULT_THEME, ...preset.theme };
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => builder.updateTheme({ ...(preset.theme as Partial<Theme>), background_image: null })}
                className="overflow-hidden rounded-lg border border-border text-left transition hover:border-border-strong hover:shadow"
                aria-label={`Apply ${preset.name} theme`}
              >
                <div className="flex h-12 items-end justify-between p-1.5" style={{ background: t.background_color }}>
                  <span className="h-1.5 w-6 rounded-full" style={{ background: t.answer_color }} />
                  <span className="h-3 w-4 rounded-[2px]" style={{ background: t.button_color }} />
                </div>
                <div className="px-2 py-1 text-[11px] font-medium">{preset.name}</div>
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Font">
        <SelectField
          value={theme.font}
          style={{ fontFamily: fontFamily(theme.font) }}
          onChange={(e) => builder.updateTheme({ font: e.target.value })}
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f.name} value={f.name}>
              {f.name}
            </option>
          ))}
        </SelectField>
      </Field>

      <div className="space-y-3">
        <div className="text-sm font-medium">Colours</div>
        {COLOR_FIELDS.map(({ key, label }) => (
          <ColorRow key={key} label={label} value={theme[key]} onChange={(hex) => builder.updateTheme({ [key]: hex })} />
        ))}
        {(lowContrast || lowAnswerContrast) && (
          <p className="rounded-md bg-danger/10 p-2.5 text-xs text-danger" role="status">
            {lowContrast ? "Question text" : "Answer text"} is hard to read against this background. Try a lighter or darker colour.
          </p>
        )}
      </div>

      <Field label="Background image" hint="PNG, JPG, WEBP or GIF up to 5 MB. It sits behind your background colour.">
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          aria-label="Upload background image"
          onChange={(e) => void uploadBackground(e.target.files?.[0])}
        />
        {theme.background_image ? (
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" loading={uploading} onClick={() => fileInput.current?.click()}>
              <ImagePlus size={15} /> Replace
            </Button>
            <Button variant="secondary" size="sm" onClick={() => builder.updateTheme({ background_image: null })}>
              <Trash2 size={15} /> Remove
            </Button>
          </div>
        ) : (
          <Button variant="secondary" size="sm" loading={uploading} onClick={() => fileInput.current?.click()}>
            <ImagePlus size={15} /> Upload image
          </Button>
        )}
      </Field>

      <button
        type="button"
        onClick={() => builder.updateTheme({ ...DEFAULT_THEME })}
        className={cn("text-sm font-medium text-accent hover:underline")}
      >
        Reset to default theme
      </button>
    </div>
  );
}
