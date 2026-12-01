import { ChoiceInput } from "./ChoiceInput";
import { DropdownInput } from "./DropdownInput";
import { FileUploadInput } from "./FileUploadInput";
import { LongTextInput } from "./LongTextInput";
import { NumberInput } from "./NumberInput";
import { RatingInput } from "./RatingInput";
import { TextInput } from "./TextInput";
import type { InputProps } from "./types";
import { YesNoInput } from "./YesNoInput";

/** Renders the right input for a question's type. Exhaustive: adding a type without an input is a compile error. */
export function AnswerInput(props: InputProps) {
  switch (props.question.type) {
    case "short_text":
    case "email":
      return <TextInput {...props} />;
    case "long_text":
      return <LongTextInput {...props} />;
    case "number":
      return <NumberInput {...props} />;
    case "multiple_choice":
      return <ChoiceInput {...props} />;
    case "dropdown":
      return <DropdownInput {...props} />;
    case "yes_no":
      return <YesNoInput {...props} />;
    case "rating":
      return <RatingInput {...props} />;
    case "file_upload":
      return <FileUploadInput {...props} />;
  }
}
