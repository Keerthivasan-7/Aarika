import { warningSigns } from "../domain/conversation";
import { translations, type Language } from "../localization";

export const guidePrompts = [
  "intro",
  "patient",
  "age",
  "correct",
  "warning",
  "severe",
  "worsening",
  "prolonged",
] as const;
export type GuidePrompt = (typeof guidePrompts)[number];

export function guidePrompt(language: Language, prompt: GuidePrompt) {
  const copy = translations[language];
  switch (prompt) {
    case "intro":
      return copy.ui.turnIntro;
    case "patient":
      return copy.ui.turnPatient;
    case "age":
      return copy.ui.turnAge;
    case "correct":
      return copy.ui.turnCorrection;
    case "warning":
      return (
        copy.ui.turnThanks +
        " " +
        copy.question.warning +
        " " +
        copy.ui.turnExamples.replace(
          "{symptoms}",
          warningSigns
            .slice(0, 3)
            .map((code) => copy.symptom[code])
            .join(", "),
        )
      );
    default:
      return copy.question[prompt];
  }
}
