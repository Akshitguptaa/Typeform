"use client";

import { Toaster as Sonner } from "sonner";

/** Typeform-style toasts: dark pills at the bottom centre (inverted in dark mode via tokens). */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      duration={3000}
      toastOptions={{
        style: {
          background: "var(--primary)",
          color: "var(--primary-text)",
          border: "none",
          borderRadius: "8px",
          fontSize: "14px",
          fontFamily: "var(--font-sans)",
        },
      }}
    />
  );
}
