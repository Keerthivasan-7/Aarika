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
export function usePreferences() {
  const [preferences, set] = useState<z.infer<typeof schema>>(() => {
    try {
      return schema.parse(
        JSON.parse(localStorage.getItem("aarika-appearance") ?? "null"),
      );
    } catch {
      return defaults;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("aarika-appearance", JSON.stringify(preferences));
    } catch {
      /* Temporary preferences still work. */
    }
    document.documentElement.lang = preferences.language;
    document.documentElement.dataset.large = String(preferences.large);
    document.documentElement.dataset.contrast = String(preferences.contrast);
    document.documentElement.dataset.reduced = String(preferences.reduced);
  }, [preferences]);
  return [preferences, set] as const;
}
