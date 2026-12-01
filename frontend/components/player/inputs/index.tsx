import type { ComponentType } from "react";
import type { QuestionType } from "@/lib/types";
import { LongTextInput } from "./LongTextInput";
import { NumberInput } from "./NumberInput";
import { TextInput } from "./TextInput";
import type { InputProps } from "./types";

function UnsupportedInput() {
  return <p className="opacity-60">This question type is not available yet.</p>;
}

/** Question type -> input component. The player renders whatever the form's questions need. */
export const INPUTS: Partial<Record<QuestionType, ComponentType<InputProps>>> = {
  short_text: TextInput,
  email: TextInput,
  long_text: LongTextInput,
  number: NumberInput,
};

export const inputFor = (type: QuestionType): ComponentType<InputProps> => INPUTS[type] ?? UnsupportedInput;
