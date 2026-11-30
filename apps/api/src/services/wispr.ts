import { randomUUID } from "node:crypto";
import { tokenResponse } from "../../../../packages/contracts";
export async function mintVoiceToken(
  key: string,
  request: typeof fetch = fetch,
) {
  const response = await request(
    "https://platform-api.wisprflow.ai/api/v1/dash/generate_access_token",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ client_id: randomUUID(), duration_secs: 300 }),
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) throw new Error("Voice unavailable");
  return tokenResponse.parse(await response.json());
}
