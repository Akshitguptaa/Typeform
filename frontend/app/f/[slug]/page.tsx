"use client";

import { use, useCallback, useEffect, useState } from "react";
import { FormPlayer } from "@/components/player/FormPlayer";
import { Button } from "@/components/ui/Button";
import { ApiError, publicApi } from "@/lib/api";
import type { PublicForm } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "ready"; form: PublicForm }
  | { status: "unavailable" }
  | { status: "error"; message: string };

/** Public respondent page: no login, shareable link. */
export default function PublicFormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      setState({ status: "ready", form: await publicApi.getForm(slug) });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setState({ status: "unavailable" });
      else setState({ status: "error", message: e instanceof ApiError ? e.message : "Something went wrong." });
    }
  }, [slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: state is set once the request resolves
    void load();
  }, [load]);

  useEffect(() => {
    if (state.status === "ready") document.title = state.form.title;
  }, [state]);

  if (state.status === "ready") return <FormPlayer form={state.form} slug={state.form.slug} />;

  if (state.status === "loading") {
    return <div className="h-dvh bg-bg" aria-busy="true" />;
  }

  return (
    <main className="grid h-dvh place-items-center bg-bg px-6 text-center">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold">
          {state.status === "unavailable" ? "This form is unavailable" : "We couldn't load this form"}
        </h1>
        <p className="mt-3 text-muted">
          {state.status === "unavailable"
            ? "It may have been unpublished or the link may be incorrect. Please check with the person who shared it."
            : state.message}
        </p>
        {state.status === "error" && (
          <Button className="mt-6" onClick={() => void load()}>
            Try again
          </Button>
        )}
      </div>
    </main>
  );
}
