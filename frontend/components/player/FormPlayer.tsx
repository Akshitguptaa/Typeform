"use client";

/**
 * The Typeform-style respondent experience: one full-screen question at a time with animated
 * transitions, keyboard navigation and a progress indicator. The same component renders the public
 * form (`slug` set) and the builder's preview (`preview` set, no network).
 */
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";
import { cn } from "@/lib/cn";
import { themeStyle } from "@/lib/theme";
import { ThankYouView, WelcomeView } from "./EndScreens";
import { BottomBar, TopProgress } from "./PlayerChrome";
import { QuestionScreen } from "./QuestionScreen";
import { usePlayer, type PlayerForm } from "./usePlayer";

interface FormPlayerProps {
  form: PlayerForm;
  slug?: string;
  preview?: boolean;
  /** Size of the player; defaults to the full viewport. */
  className?: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function FormPlayer({ form, slug, preview = false, className }: FormPlayerProps) {
  const player = usePlayer({ form, slug, preview });
  const reduceMotion = useReducedMotion();
  const { stage, start, advance, back } = player;

  // Keyboard: Enter advances/starts, Up/Down navigate when no text field has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!target?.isContentEditable;

      if (e.key === "Enter") {
        if (tag === "BUTTON" || tag === "A") return; // let the native click happen
        if (stage === "welcome") {
          e.preventDefault();
          start();
        } else if (stage === "question" && !typing) {
          e.preventDefault();
          advance();
        }
      } else if (stage === "question" && !typing) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          advance();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          back();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [stage, start, advance, back]);

  const variants = {
    enter: (d: number) => ({ opacity: 0, y: reduceMotion ? 0 : d * 56 }),
    center: { opacity: 1, y: 0 },
    exit: (d: number) => ({ opacity: 0, y: reduceMotion ? 0 : d * -56 }),
  };

  const { current } = player;
  const screenKey = stage === "welcome" ? "welcome" : stage === "done" ? "done" : (current?.id ?? "empty");

  let content;
  if (form.questions.length === 0) {
    content = (
      <p className="px-6 text-center text-[20px] opacity-70">This form doesn&apos;t have any questions yet.</p>
    );
  } else if (stage === "welcome") {
    content = <WelcomeView welcome={form.welcome} formTitle={form.title} onStart={start} />;
  } else if (stage === "done") {
    content = <ThankYouView thankYou={form.thank_you} onRestart={preview ? player.restart : undefined} />;
  } else if (current) {
    content = (
      <div className="mx-auto w-full max-w-[720px] px-5 md:px-0">
        <QuestionScreen
          question={current}
          number={player.number}
          value={player.answers[current.id]}
          error={player.errors[current.id]}
          shake={player.shake}
          isLast={player.isLast}
          submitting={player.submitting}
          submitError={player.submitError}
          onChange={(value) => player.setAnswer(current.id, value)}
          onEnter={advance}
          onChoose={(value) => player.answerAndAdvance(current.id, value)}
          uploadFile={player.uploadFile}
        />
      </div>
    );
  }

  return (
    <div className={cn("relative flex flex-col overflow-hidden", className ?? "h-dvh")} style={themeStyle(form.theme)}>
      <TopProgress percent={stage === "done" ? 100 : player.percent} />

      <main className="flex flex-1 overflow-y-auto pt-10 pb-28">
        <div className="m-auto w-full">
          <AnimatePresence mode="wait" custom={player.direction}>
            <motion.div
              key={screenKey}
              custom={player.direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduceMotion ? 0.01 : 0.38, ease: EASE }}
            >
              {content}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {stage === "question" && form.questions.length > 0 && (
        <BottomBar
          answered={player.answeredCount}
          total={player.total}
          percent={player.percent}
          canGoBack={player.canGoBack}
          onBack={back}
          onNext={advance}
        />
      )}
    </div>
  );
}
