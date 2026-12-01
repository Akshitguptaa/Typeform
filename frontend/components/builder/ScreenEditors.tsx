"use client";

import { TextAreaField, TextField } from "@/components/ui/Fields";
import { Field, ToggleRow } from "./Field";
import type { Builder } from "./useBuilder";

const isHttpUrl = (value: string) => /^https?:\/\/\S+$/i.test(value);

export function WelcomeEditor({ builder }: { builder: Builder }) {
  const welcome = builder.form!.welcome;
  return (
    <div className="space-y-5 p-4">
      <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Welcome screen</h2>
      <ToggleRow
        label="Show welcome screen"
        hint="Greet respondents before the first question."
        checked={welcome.enabled}
        onChange={(enabled) => builder.updateWelcome({ enabled })}
      />
      <Field label="Title">
        <TextField
          value={welcome.title}
          maxLength={120}
          placeholder="Welcome"
          onChange={(e) => builder.updateWelcome({ title: e.target.value })}
        />
      </Field>
      <Field label="Description">
        <TextAreaField
          value={welcome.description}
          maxLength={400}
          placeholder="Tell people what this form is about"
          onChange={(e) => builder.updateWelcome({ description: e.target.value })}
        />
      </Field>
      <Field label="Button text">
        <TextField
          value={welcome.button_text}
          maxLength={30}
          placeholder="Start"
          onChange={(e) => builder.updateWelcome({ button_text: e.target.value })}
        />
      </Field>
    </div>
  );
}

export function ThankYouEditor({ builder }: { builder: Builder }) {
  const thanks = builder.form!.thank_you;
  const badUrl = !!thanks.button_url && !isHttpUrl(thanks.button_url);
  return (
    <div className="space-y-5 p-4">
      <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Thank you screen</h2>
      <Field label="Title">
        <TextField
          value={thanks.title}
          maxLength={120}
          placeholder="Thanks for completing this form!"
          onChange={(e) => builder.updateThankYou({ title: e.target.value })}
        />
      </Field>
      <Field label="Description">
        <TextAreaField
          value={thanks.description}
          maxLength={400}
          onChange={(e) => builder.updateThankYou({ description: e.target.value })}
        />
      </Field>
      <Field label="Button text" hint="Leave blank for no button.">
        <TextField
          value={thanks.button_text}
          maxLength={30}
          placeholder="Visit our website"
          onChange={(e) => builder.updateThankYou({ button_text: e.target.value })}
        />
      </Field>
      <Field label="Button link" hint={badUrl ? undefined : "Where the button sends people (https://...)."}>
        <TextField
          value={thanks.button_url}
          type="url"
          placeholder="https://example.com"
          aria-invalid={badUrl}
          className={badUrl ? "border-danger" : undefined}
          onChange={(e) => builder.updateThankYou({ button_url: e.target.value })}
        />
        {badUrl && <p className="text-xs text-danger">Enter a full link starting with http:// or https://</p>}
      </Field>
    </div>
  );
}
