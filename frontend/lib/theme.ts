/**
 * Form theming. A theme is plain JSON stored on the form; here it becomes CSS variables applied
 * to the root of the player, so the builder preview and the public form render identically.
 */
import type { CSSProperties } from "react";
import { assetUrl } from "./api";
import type { Theme } from "./types";

export interface FontOption {
  name: string;
  cssVar: string;
  fallback: string;
}

export const FONT_OPTIONS: FontOption[] = [
  { name: "Inter", cssVar: "--font-inter", fallback: "sans-serif" },
  { name: "Poppins", cssVar: "--font-poppins", fallback: "sans-serif" },
  { name: "Space Grotesk", cssVar: "--font-space-grotesk", fallback: "sans-serif" },
  { name: "Playfair Display", cssVar: "--font-playfair", fallback: "serif" },
  { name: "Lora", cssVar: "--font-lora", fallback: "serif" },
  { name: "Roboto Mono", cssVar: "--font-roboto-mono", fallback: "monospace" },
];

export const DEFAULT_THEME: Theme = {
  mode: "light",
  font: "Inter",
  background_color: "#FFFFFF",
  background_image: null,
  question_color: "#191919",
  answer_color: "#0445AF",
  button_color: "#0445AF",
  button_text_color: "#FFFFFF",
};

/** One-click starting points shown in the Design panel. */
export const THEME_PRESETS: { name: string; theme: Partial<Theme> }[] = [
  { name: "Classic", theme: { mode: "light", background_color: "#FFFFFF", question_color: "#191919", answer_color: "#0445AF", button_color: "#0445AF", button_text_color: "#FFFFFF" } },
  { name: "Midnight", theme: { mode: "dark", background_color: "#0B1020", question_color: "#F4F1EA", answer_color: "#F5C26B", button_color: "#F5C26B", button_text_color: "#0B1020" } },
  { name: "Forest", theme: { mode: "dark", background_color: "#0F3D2E", question_color: "#EAF5EE", answer_color: "#9BE7B8", button_color: "#9BE7B8", button_text_color: "#0F3D2E" } },
  { name: "Lavender", theme: { mode: "light", background_color: "#F3F0FF", question_color: "#1E1B4B", answer_color: "#6D28D9", button_color: "#6D28D9", button_text_color: "#FFFFFF" } },
  { name: "Sunset", theme: { mode: "light", background_color: "#FFF4EC", question_color: "#3B1D0E", answer_color: "#D9480F", button_color: "#D9480F", button_text_color: "#FFFFFF" } },
];

export const resolveTheme = (theme: Partial<Theme> | undefined): Theme => ({ ...DEFAULT_THEME, ...(theme ?? {}) });

export function fontFamily(name: string): string {
  const option = FONT_OPTIONS.find((f) => f.name === name) ?? FONT_OPTIONS[0];
  return `var(${option.cssVar}), ${option.fallback}`;
}

/** CSS custom properties consumed by the player components (see components/player). */
export function themeStyle(input: Partial<Theme> | undefined): CSSProperties {
  const t = resolveTheme(input);
  const style: Record<string, string> = {
    "--tf-bg": t.background_color,
    "--tf-question": t.question_color,
    "--tf-answer": t.answer_color,
    "--tf-button": t.button_color,
    "--tf-button-text": t.button_text_color,
    fontFamily: fontFamily(t.font),
    color: t.question_color,
    backgroundColor: t.background_color,
  };
  if (t.background_image) {
    style.backgroundImage = `url("${assetUrl(t.background_image)}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
  }
  return style as CSSProperties;
}

export const isHexColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #rrggbb colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Translucent version of the answer colour, e.g. for choice backgrounds and underlines. */
export const tint = (percent: number) => `color-mix(in srgb, var(--tf-answer) ${percent}%, transparent)`;
