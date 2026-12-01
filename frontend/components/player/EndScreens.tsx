"use client";

import type { ThankYouScreen, WelcomeScreen } from "@/lib/types";
import { EnterHint, PlayerButton } from "./parts";

/** Optional first screen: title, description and a Start button. */
export function WelcomeView({
  welcome,
  formTitle,
  onStart,
}: {
  welcome: Partial<WelcomeScreen>;
  formTitle: string;
  onStart: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center px-6 text-center">
      <h1 className="text-[32px] leading-tight font-medium md:text-[44px]">{welcome.title || formTitle}</h1>
      {welcome.description && (
        <p className="mt-4 text-[18px] whitespace-pre-line opacity-75 md:text-[22px]">{welcome.description}</p>
      )}
      <div className="mt-8 flex flex-col items-center gap-2">
        <PlayerButton onClick={onStart} showCheck={false}>
          {welcome.button_text || "Start"}
        </PlayerButton>
        <EnterHint />
      </div>
    </div>
  );
}

/** Final screen shown after a successful submit. */
export function ThankYouView({
  thankYou,
  onRestart,
}: {
  thankYou: Partial<ThankYouScreen>;
  /** Only passed in builder preview, so creators can run through the form again. */
  onRestart?: () => void;
}) {
  // Only http(s) links are rendered: never let a creator-supplied "javascript:" url through.
  const hasLink = !!thankYou.button_text && /^https?:\/\/\S+$/i.test(thankYou.button_url ?? "");
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center px-6 text-center">
      <h1 className="text-[32px] leading-tight font-medium md:text-[44px]">
        {thankYou.title || "Thanks for completing this form!"}
      </h1>
      {thankYou.description && (
        <p className="mt-4 text-[18px] whitespace-pre-line opacity-75 md:text-[22px]">{thankYou.description}</p>
      )}
      <div className="mt-8 flex items-center gap-4">
        {hasLink && (
          <a
            href={thankYou.button_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center rounded-[4px] px-4 text-[20px] font-medium transition hover:opacity-90"
            style={{ background: "var(--tf-button)", color: "var(--tf-button-text)" }}
          >
            {thankYou.button_text}
          </a>
        )}
        {onRestart && (
          <button
            type="button"
            onClick={onRestart}
            className="text-[16px] font-medium underline underline-offset-4 opacity-80 hover:opacity-100"
            style={{ color: "var(--tf-answer)" }}
          >
            Start over
          </button>
        )}
      </div>
    </div>
  );
}
