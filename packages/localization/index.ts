import en from "./en.json";
import ta from "./ta.json";
import te from "./te.json";
import hi from "./hi.json";
export const translations = { en, ta, te, hi } satisfies Record<
  string,
  typeof en
>;
export type Language = keyof typeof translations;
export type Copy = typeof en;
export const locales = {
  en: "en-IN",
  ta: "ta-IN",
  te: "te-IN",
  hi: "hi-IN",
} as const;
export const languageNames = {
  ta: "தமிழ்",
  te: "తెలుగు",
  hi: "हिन्दी",
  en: "English",
} as const;
