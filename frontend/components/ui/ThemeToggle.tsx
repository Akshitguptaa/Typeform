"use client";

import { Moon, Sun } from "lucide-react";
import { useColorMode } from "@/lib/useColorMode";

/** Light/dark switch for the app chrome (dashboard, builder, results). */
export function ThemeToggle() {
  const { mode, toggle } = useColorMode();
  const label = mode === "dark" ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="grid h-9 w-9 place-items-center rounded-md text-muted transition hover:bg-surface-2 hover:text-text"
    >
      {/* Render nothing until mounted so server and client markup match. */}
      {mode === null ? null : mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
