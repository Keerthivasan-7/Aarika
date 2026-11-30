import { warningSigns } from "../domain/conversation";
import { languageNames, translations, type Language } from "../localization";

export const guidePrompts = [
  "intro",
  "patient",
  "age",
  "correct",
  "warning",
  "severe",
  "worsening",
  "prolonged",
  "lang",
  "consent",
  "mood_safety",
  "mood_impact",
  "intake_onset",
  "intake_more",
  "intake_more_detail",
  "intake_dep",
  "intake_mood_safety",
  "intake_mood_safety_other",
  "intake_mood_onset",
  "outcome_home",
  "outcome_few_days",
  "outcome_today",
  "outcome_emergency",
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
    case "lang":
      return languageNames[language];
    case "consent":
      return copy.ui.consentBody + " " + copy.ui.voicePrivacy;
    case "mood_safety":
    case "mood_impact":
    case "severe":
    case "worsening":
    case "prolonged":
      return copy.question[prompt];
    case "intake_onset":
      return copy.ui.intakeOnset;
    case "intake_more":
      return copy.ui.intakeMore;
    case "intake_more_detail":
      return copy.ui.intakeMoreDetail;
    case "intake_dep":
      return copy.ui.intakeDep;
    case "intake_mood_safety":
      return copy.ui.intakeMoodSafety;
    case "intake_mood_safety_other":
      return copy.ui.intakeMoodSafetyOther;
    case "intake_mood_onset":
      return copy.ui.intakeMoodOnset;
    case "outcome_home":
      return copy.outcome.HOME_CARE + ". " + copy.detail.HOME_CARE;
    case "outcome_few_days":
      return copy.outcome.DOCTOR_FEW_DAYS + ". " + copy.detail.DOCTOR_FEW_DAYS;
    case "outcome_today":
      return copy.outcome.DOCTOR_TODAY + ". " + copy.detail.DOCTOR_TODAY;
    case "outcome_emergency":
      return copy.outcome.EMERGENCY + ". " + copy.detail.EMERGENCY;
  }
}
