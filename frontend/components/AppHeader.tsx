import Link from "next/link";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function Logo() {
  return (
    <Link href="/forms" className="flex items-center gap-2 font-semibold tracking-tight" aria-label="Typeform Builder home">
      <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
        <rect width="28" height="20" rx="5" fill="currentColor" />
        <rect x="19" y="4" width="3" height="12" rx="1.5" fill="var(--bg)" />
      </svg>
      <span className="text-lg">Typeform Builder</span>
    </Link>
  );
}

/** Top bar for the dashboard. (The builder and results have their own, denser header.) */
export function AppHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          {children}
          <ThemeToggle />
          <div
            className="ml-1 grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
            title="Default Creator"
          >
            DC
          </div>
        </div>
      </div>
    </header>
  );
}
