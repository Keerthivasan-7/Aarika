import { z } from "zod";
import {
  conversationRepairResponse,
  type RepairInteraction,
} from "../../../../packages/contracts";

const situation: Record<RepairInteraction, string> = {
  open_reply: "A voice interface expected an open-ended reply.",
  confirmation:
    "A voice interface expected confirmation or a simple correction.",
  choice: "A voice interface expected selection from a small list of answers.",
};
export async function chooseRepairStyle(
  key: string,
  interaction: RepairInteraction,
  request: typeof fetch = fetch,
) {
  const response = await request(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  situation[interaction] +
                  " The reply could not be used. Choose the simplest accessibility recovery style for an older adult: repeat (ask them to try again), one_detail (ask for one short detail), or use_choices (point to speech and on-screen choices). Return only a style ID.",
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(conversationRepairResponse, {
            target: "draft-7",
          }),
          maxOutputTokens: 128,
          thinkingConfig: { thinkingLevel: "MINIMAL" },
        },
      }),
      signal: AbortSignal.timeout(2300),
      redirect: "error",
    },
  );
  if (!response.ok) throw new Error("Conversation help unavailable");
  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts as
    | { thought?: boolean; text?: string }[]
    | undefined;
  const result =
    parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("") ?? "";
  return conversationRepairResponse.parse(JSON.parse(result));
}
