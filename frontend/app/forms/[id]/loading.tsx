/** Suspense fallback for /forms/[id]/* (required for dynamic routes with Cache Components). */
export default function Loading() {
  return <div className="h-dvh animate-pulse bg-surface-2" aria-busy="true" />;
}
