import type { ComponentType } from "react";
import type { QuestionType } from "@/lib/types";
import { ChoiceInput } from "./ChoiceInput";
import { DropdownInput } from "./DropdownInput";
import { FileUploadInput } from "./FileUploadInput";
import { LongTextInput } from "./LongTextInput";
import { NumberInput } from "./NumberInput";
import { RatingInput } from "./RatingInput";
import { TextInput } from "./TextInput";
import type { InputProps } from "./types";
import { YesNoInput } from "./YesNoInput";

/** Question type -> input component. The player renders whatever the form's questions need. */
export const INPUTS: Record<QuestionType, ComponentType<InputProps>> = {
  short_text: TextInput,
  email: TextInput,
  long_text: LongTextInput,
  number: NumberInput,
  multiple_choice: ChoiceInput,
  dropdown: DropdownInput,
  yes_no: YesNoInput,
  rating: RatingInput,
  file_upload: FileUploadInput,
};

export const inputFor = (type: QuestionType): ComponentType<InputProps> => INPUTS[type];
