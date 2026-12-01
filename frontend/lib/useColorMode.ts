"use client";

import { useCallback, useEffect, useState } from "react";

export type ColorMode = "light" | "dark";
const KEY = "tf-color-mode";

/** Inline script (see app/layout.tsx) that applies the saved/OS mode before first paint. */
export const COLOR_MODE_SCRIPT = `(function(){try{var m=localStorage.getItem("${KEY}");if(!m){m=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.classList.toggle("dark",m==="dark")}catch(e){}})();`;

/** App-wide dark mode: class on <html>, persisted in localStorage, defaulting to the OS setting. */
export function useColorMode() {
  const [mode, setMode] = useState<ColorMode | null>(null); // null until mounted (avoids hydration mismatch)

  useEffect(() => {
    // Reading the class after mount (not during render) keeps server and client markup identical.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  const apply = useCallback((next: ColorMode) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable: still works for this session */
    }
    setMode(next);
  }, []);

  const toggle = useCallback(() => apply(mode === "dark" ? "light" : "dark"), [apply, mode]);
  return { mode, toggle };
}
