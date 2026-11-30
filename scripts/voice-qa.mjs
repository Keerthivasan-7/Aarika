import { existsSync } from "node:fs";
import { z } from "zod";

const model = "gemini-3.1-flash-lite";
const seed = [
  ["en", "I have a cough"],
  ["en", "I do not have a headache"],
  ["ta", "எனக்கு இருமல் உள்ளது"],
  ["ta", "எனக்கு தலைவலி இல்லை"],
  ["te", "నాకు దగ్గు ఉంది"],
  ["te", "నాకు తలనొప్పి లేదు"],
  ["hi", "मुझे खाँसी है"],
  ["hi", "मुझे सिर में दर्द नहीं है"],
];
const oneCase = z.strictObject({
  index: z
    .number()
    .int()
    .min(0)
    .max(seed.length - 1),
  alternate: z.string().trim().min(3).max(150),
});
const output = z.strictObject({ cases: z.array(oneCase).length(seed.length) });

if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.GEMINI_API_KEY) {
  console.error("Set GEMINI_API_KEY before running fictional voice QA.");
  process.exitCode = 1;
} else {
  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        model +
        ":generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text:
                    "For a software test, rephrase each fictional line as a short everyday utterance in the same language, preserving the symptom and whether it is present or absent. Output each zero-based index exactly once. Use no names, identifiers, new symptoms, or advice. Fictional inputs: " +
                    JSON.stringify(seed),
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: z.toJSONSchema(output, { target: "draft-7" }),
            maxOutputTokens: 1024,
            thinkingConfig: { thinkingLevel: "MINIMAL" },
          },
        }),
        signal: AbortSignal.timeout(22000),
        redirect: "error",
      },
    );
    if (!response.ok) throw new Error("Gemini HTTP " + response.status);
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("");
    const result = output.parse(JSON.parse(text ?? ""));
    if (new Set(result.cases.map((item) => item.index)).size !== seed.length)
      throw new Error("Gemini returned incomplete coverage");
    console.log(
      JSON.stringify(
        result.cases
          .sort((a, b) => a.index - b.index)
          .map(({ index, alternate }) => ({
            language: seed[index][0],
            fictionalSource: seed[index][1],
            alternate,
          })),
        null,
        2,
      ),
    );
  } catch (error) {
    const message =
      error instanceof Error && /^Gemini HTTP \d{3}$/.test(error.message)
        ? error.message
        : "Gemini fictional voice QA did not complete.";
    console.error(message);
    process.exitCode = 1;
  }
}
