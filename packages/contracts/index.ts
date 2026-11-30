import { z } from "zod";
import rules from "../rules/v1.json";
import { ages, outcomes } from "../domain/conversation";
import { guidePrompts } from "../voice/prompts";
const symptoms = Object.keys(rules.phrases) as [
  keyof typeof rules.phrases,
  ...(keyof typeof rules.phrases)[],
];
export const languageSchema = z.enum(["en", "ta", "te", "hi", "ml", "kn"]);
export const patientSchema = z.enum([
  "self",
  "mother",
  "father",
  "child",
  "other",
  "unknown",
]);
export const answerSchema = z.enum(["yes", "no", "unsure"]);
const questionSchema = z.enum([
  "warning",
  "severe",
  "worsening",
  "prolonged",
  "mood_safety",
  "mood_impact",
]);
const symptomSchema = z.enum(symptoms);
const durationSchema = z.strictObject({
  value: z.number().int().min(0).max(999),
  unit: z.enum(["hour", "day", "week"]),
});
export const cardSchema = z
  .strictObject({
    id: z.uuid(),
    createdAt: z.iso.datetime(),
    language: languageSchema,
    patient: patientSchema,
    age: z.enum(ages),
    symptoms: z.array(symptomSchema).max(16),
    warningSigns: z.array(symptomSchema).max(13),
    duration: durationSchema.optional(),
    symptomDurations: z.partialRecord(symptomSchema, durationSchema).optional(),
    answers: z.partialRecord(questionSchema, answerSchema),
    uncertain: z.array(symptomSchema).max(16),
    unsupported: z.boolean(),
    outcome: z.enum(outcomes),
    version: z
      .string()
      .regex(/^\d+\.\d+\.\d+$/)
      .max(15),
    demo: z.boolean(),
  })
  .refine(
    (card) => {
      if (!card.symptomDurations) return true;
      const reported = new Set([...card.symptoms, ...card.warningSigns]);
      return (
        !card.duration &&
        Object.keys(card.symptomDurations).every((code) =>
          reported.has(code as (typeof symptoms)[number]),
        )
      );
    },
    {
      path: ["symptomDurations"],
      message: "Use one duration format and include only reported symptoms.",
    },
  );
export type Card = z.infer<typeof cardSchema>;
export const capabilitiesSchema = z.strictObject({
  wispr: z.boolean(),
  naturalVoice: z.literal(true).optional(),
  conversationHelp: z.literal(true).optional(),
  supabase: z
    .strictObject({ url: z.url(), publishableKey: z.string() })
    .nullable(),
});
export const conversationRepairRequest = z.strictObject({
  interaction: z.enum(["open_reply", "confirmation", "choice"]),
});
export const conversationRepairResponse = z.strictObject({
  style: z.enum(["repeat", "one_detail", "use_choices"]),
});
export type RepairInteraction = z.infer<
  typeof conversationRepairRequest
>["interaction"];
export type RepairStyle = z.infer<typeof conversationRepairResponse>["style"];
export const voicePromptRequest = z.strictObject({
  language: languageSchema,
  prompt: z.enum(guidePrompts),
});
export type Capabilities = z.infer<typeof capabilitiesSchema>;
export const errors = z.enum([
  "INVALID_INPUT",
  "UNAUTHENTICATED",
  "NOT_FOUND",
  "NOT_CONFIGURED",
  "UPSTREAM_UNAVAILABLE",
  "RATE_LIMITED",
  "CONSENT_REQUIRED",
  "INTERNAL_ERROR",
]);
export const errorSchema = z.strictObject({
  error: z.strictObject({ code: errors }),
});
export type ErrorCode = z.infer<typeof errors>;
export const tokenRequest = z.strictObject({ consent: z.literal(true) });
export const tokenResponse = z.strictObject({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
});
export const cloudConsent = z.strictObject({ granted: z.boolean() });
export const consentState = z.strictObject({ granted: z.boolean() });
export const historySchema = z.strictObject({
  items: z.array(cardSchema),
  next: z.number().int().nonnegative().nullable(),
});
export const historyQuery = z.strictObject({
  offset: z.coerce.number().int().min(0).max(10000).default(0),
});
