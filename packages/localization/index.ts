import en from "./en.json";
import ta from "./ta.json";
import te from "./te.json";
import hi from "./hi.json";
import ml from "./ml.json";
import kn from "./kn.json";

export type Copy = typeof en;
type PartialCopy = {
  [K in keyof Copy]: Partial<Copy[K]>;
};
function withFallback(partial: PartialCopy): Copy {
  return {
    ui: { ...en.ui, ...partial.ui },
    symptom: { ...en.symptom, ...partial.symptom },
    patient: { ...en.patient, ...partial.patient },
    age: { ...en.age, ...partial.age },
    question: { ...en.question, ...partial.question },
    outcome: { ...en.outcome, ...partial.outcome },
    detail: { ...en.detail, ...partial.detail },
    demo: { ...en.demo, ...partial.demo },
    site: { ...en.site, ...partial.site },
    report: { ...en.report, ...partial.report },
    care: { ...en.care, ...partial.care },
  };
}
export const translations = {
  en,
  ta: withFallback(ta),
  hi: withFallback(hi),
  te: withFallback(te),
  ml: withFallback(ml),
  kn: withFallback(kn),
} satisfies Record<string, Copy>;
export type Language = keyof typeof translations;
export const locales = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
  te: "te-IN",
  ml: "ml-IN",
  kn: "kn-IN",
} as const;
export const languageNames = {
  en: "English",
  ta: "தமிழ்",
  hi: "हिन्दी",
  te: "తెలుగు",
  ml: "മലയാളം",
  kn: "ಕನ್ನಡ",
} as const;
