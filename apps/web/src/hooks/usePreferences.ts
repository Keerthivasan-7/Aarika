import { useEffect, useState } from "react";
import { z } from "zod";
import { languageSchema } from "../../../../packages/contracts";
const schema = z.object({
  language: languageSchema,
  rate: z.number().min(0.65).max(1.2),
  large: z.boolean(),
  contrast: z.boolean(),
  reduced: z.boolean(),
});
const defaults = {
  language: "en",
  rate: 0.85,
  large: false,
  contrast: false,
  reduced: false,
} as const;
const storageKey = "aarika-appearance";
export function usePreferences() {
  const [languageSaved, setLanguageSaved] = useState(() => {
    try {
      return schema.safeParse(
        JSON.parse(localStorage.getItem(storageKey) ?? "null"),
      ).success;
    } catch {
      return false;
    }
  });
  const [preferences, set] = useState<z.infer<typeof schema>>(() => {
    try {
      return schema.parse(
        JSON.parse(localStorage.getItem(storageKey) ?? "null"),
      );
    } catch {
      return defaults;
    }
  });
  useEffect(() => {
    if (languageSaved) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(preferences));
      } catch {
        /* Temporary preferences still work. */
      }
    }
    document.documentElement.lang = preferences.language;
    document.documentElement.dataset.large = String(preferences.large);
    document.documentElement.dataset.contrast = String(preferences.contrast);
    document.documentElement.dataset.reduced = String(preferences.reduced);
  }, [preferences, languageSaved]);
  const updatePreferences: typeof set = (value) => {
    setLanguageSaved(true);
    set(value);
  };
  return [
    preferences,
    updatePreferences,
    languageSaved,
    () => setLanguageSaved(true),
  ] as const;
}
