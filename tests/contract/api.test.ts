import { afterEach, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { parse } from "node:querystring";
import { createApp } from "../../apps/api/src/app";
import { config } from "../../apps/api/src/config";
import { synthesizePrompt } from "../../apps/api/src/services/elevenlabs";
import {
  chooseRepairStyle,
  synthesizeGeminiPrompt,
} from "../../apps/api/src/services/gemini";
import {
  RepositoryError,
  type ConsultationRepository,
} from "../../apps/api/src/repositories/supabase";
import {
  capabilitiesSchema,
  errorSchema,
  cardSchema,
} from "../../packages/contracts";
import spec from "../../docs/openapi.json";
let server: Server | undefined;
afterEach(async () => {
  if (server) {
    await new Promise<void>((resolve) => server!.close(() => resolve()));
    server = undefined;
  }
});
const connected = {
  SUPABASE_URL: "https://example.invalid",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_only",
};
const sample = cardSchema.parse({
  id: "00000000-0000-4000-8000-000000000001",
  createdAt: "2026-11-27T00:00:00.000Z",
  language: "en",
  patient: "self",
  age: "adult",
  symptoms: ["cough_cold"],
  warningSigns: [],
  answers: { warning: "no" },
  uncertain: [],
  unsupported: false,
  outcome: "DOCTOR_FEW_DAYS",
  version: "1.0.0",
  demo: true,
});
const repo: ConsultationRepository = {
  history: async () => [sample],
  get: async () => sample,
  save: async () => {},
  remove: async () => true,
  consent: async () => true,
  setConsent: async (value) => value,
};
async function start(
  env: NodeJS.ProcessEnv = {},
  deps?: Parameters<typeof createApp>[1],
) {
  server = createApp(config(env), deps).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string")
    throw Error("Missing API address");
  return (path: string, method = "GET", body?: unknown, token?: string) =>
    fetch("http://127.0.0.1:" + address.port + "/api/v1" + path, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
}
const error = async (response: Response, status: number, code: string) => {
  expect(response.status).toBe(status);
  expect(errorSchema.parse(await response.json()).error.code).toBe(code);
  expect(response.headers.get("cache-control")).toBe("no-store");
};
describe("API version 1", () => {
  it("validates History query parameters after removing Vercel rewrite metadata", async () => {
    vi.stubEnv("SUPABASE_URL", connected.SUPABASE_URL);
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", connected.SUPABASE_PUBLISHABLE_KEY);
    try {
      const { default: backend } = await import("../../apps/api/src/vercel");
      server = createServer((req, res) => {
        const query = new URL(req.url!, "http://localhost").search.slice(1);
        Object.defineProperty(req, "query", {
          configurable: true,
          get: () => parse(query),
        });
        backend(req, res);
      }).listen(0, "127.0.0.1");
      await once(server, "listening");
      const address = server.address();
      if (!address || typeof address === "string")
        throw Error("Missing API address");
      const url = `http://127.0.0.1:${address.port}/api/backend?__aarika_path=consultations`;
      await error(await fetch(url + "&offset=0"), 401, "UNAUTHENTICATED");
      await error(
        await fetch(url + "&offset=0&offset=1"),
        400,
        "INVALID_INPUT",
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it("accepts structured timings for reported symptoms only", async () => {
    const save = vi.fn(async () => {});
    const call = await start(connected, {
      authenticate: async () => ({ ...repo, save }),
      mintVoiceToken: vi.fn(),
    });
    const card = {
      ...sample,
      symptoms: ["cough_cold", "fever"],
      symptomDurations: { fever: { value: 1, unit: "day" } },
    };
    expect((await call("/consultations", "POST", card, "valid")).status).toBe(
      204,
    );
    expect(save).toHaveBeenCalledWith(card);
    await error(
      await call(
        "/consultations",
        "POST",
        { ...card, symptomDurations: { headache: { value: 1, unit: "day" } } },
        "valid",
      ),
      400,
      "INVALID_INPUT",
    );
  });
  it("serves health, capabilities and explicit unavailable responses", async () => {
    const call = await start();
    expect(await (await call("/health")).json()).toEqual({ status: "ok" });
    expect(
      capabilitiesSchema.parse(await (await call("/capabilities")).json()),
    ).toEqual({ wispr: false, supabase: null });
    await error(await call("/consultations"), 503, "NOT_CONFIGURED");
    await error(
      await call("/wispr/token", "POST", { consent: true }),
      503,
      "NOT_CONFIGURED",
    );
    await error(
      await call("/voice/prompt", "POST", { language: "en", prompt: "intro" }),
      503,
      "NOT_CONFIGURED",
    );
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining([
        "/health",
        "/capabilities",
        "/wispr/token",
        "/voice/prompt",
        "/conversation/repair",
        "/consultations",
        "/consultations/{id}",
        "/consultations/{id}/handoff",
        "/consents/cloud",
      ]),
    );
  });
  it("rejects unstructured content, invalid dates and unconsented token requests", async () => {
    const call = await start();
    await error(
      await call("/consultations", "POST", {
        ...sample,
        transcript: "synthetic",
      }),
      400,
      "INVALID_INPUT",
    );
    await error(
      await call("/consultations", "POST", { ...sample, createdAt: "invalid" }),
      400,
      "INVALID_INPUT",
    );
    await error(
      await call("/wispr/token", "POST", { consent: false }),
      400,
      "INVALID_INPUT",
    );
    await error(await call("/consultations?offset=-1"), 400, "INVALID_INPUT");
  });
  it("requires a valid access token and uses only the authenticated repository", async () => {
    const authenticate = vi.fn(async (_conf: unknown, token: string) => {
      if (token !== "valid") throw new RepositoryError("auth");
      return repo;
    });
    const call = await start(connected, {
      authenticate,
      mintVoiceToken: vi.fn(),
    });
    await error(await call("/consultations"), 401, "UNAUTHENTICATED");
    await error(
      await call("/consultations", "GET", undefined, "invalid"),
      401,
      "UNAUTHENTICATED",
    );
    expect(
      await (await call("/consultations", "GET", undefined, "valid")).json(),
    ).toEqual({ items: [sample], next: null });
    expect((await call("/consultations", "POST", sample, "valid")).status).toBe(
      204,
    );
    expect(
      await (
        await call(
          "/consultations/" + sample.id + "/handoff",
          "GET",
          undefined,
          "valid",
        )
      ).json(),
    ).toEqual(sample);
    expect(
      await (
        await call("/consents/cloud", "PUT", { granted: false }, "valid")
      ).json(),
    ).toEqual({ granted: false });
  });
  it("maps consent, ownership and upstream failures to privacy-safe errors", async () => {
    const call = await start(connected, {
      authenticate: async () => ({
        ...repo,
        save: async () => {
          throw new RepositoryError("consent");
        },
        get: async () => null,
        history: async () => {
          throw new RepositoryError("upstream");
        },
      }),
      mintVoiceToken: vi.fn(),
    });
    await error(
      await call("/consultations", "POST", sample, "valid"),
      403,
      "CONSENT_REQUIRED",
    );
    await error(
      await call("/consultations/" + sample.id, "GET", undefined, "valid"),
      404,
      "NOT_FOUND",
    );
    await error(
      await call("/consultations", "GET", undefined, "valid"),
      503,
      "UPSTREAM_UNAVAILABLE",
    );
  });
  it("rate limits metered token minting and never exposes the organization key", async () => {
    const mintVoiceToken = vi.fn(async () => ({
      access_token: "synthetic-client-token",
      expires_in: 300,
    }));
    const call = await start(
      { WISPR_API_KEY: "synthetic-org-key" },
      { authenticate: vi.fn(), mintVoiceToken },
    );
    for (let n = 0; n < 5; n++) {
      const response = await call("/wispr/token", "POST", { consent: true });
      expect(await response.json()).toEqual({
        access_token: "synthetic-client-token",
        expires_in: 300,
      });
    }
    await error(
      await call("/wispr/token", "POST", { consent: true }),
      429,
      "RATE_LIMITED",
    );
    expect(mintVoiceToken).toHaveBeenCalledTimes(5);
  });
});
it("accepts only preset prompts and never accepts patient text for ElevenLabs", async () => {
  const mockFetch = vi.fn<typeof fetch>(
    async () =>
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "content-type": "audio/mpeg" },
      }),
  );
  const call = await start(
    {
      ELEVENLABS_API_KEY: "fixture-value",
      ELEVENLABS_VOICE_ID: "fixtureVoice",
    },
    {
      authenticate: vi.fn(),
      mintVoiceToken: vi.fn(),
      synthesizePrompt: (settings, language, prompt) =>
        synthesizePrompt(settings, language, prompt, mockFetch),
    },
  );
  expect(await (await call("/capabilities")).json()).toEqual({
    wispr: false,
    supabase: null,
    naturalVoice: true,
  });
  await error(
    await call("/voice/prompt", "POST", {
      language: "ta",
      prompt: "intro",
      text: "Fictional patient text",
    }),
    400,
    "INVALID_INPUT",
  );
  expect(mockFetch).not.toHaveBeenCalled();
  const result = await call("/voice/prompt", "POST", {
    language: "ta",
    prompt: "intro",
  });
  expect(result.status).toBe(200);
  expect(result.headers.get("content-type")).toBe("audio/mpeg");
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect([...new Uint8Array(await result.arrayBuffer())]).toEqual([1, 2, 3]);
  expect(JSON.parse(String(mockFetch.mock.calls[0][1]?.body))).toMatchObject({
    model_id: "eleven_v3",
    language_code: "ta",
    text: expect.stringContaining("கேட்கிறேன்"),
  });
});
it("sends Gemini only a generic interaction and rejects patient content", async () => {
  const mockFetch = vi.fn<typeof fetch>(async () =>
    Response.json({
      candidates: [
        { content: { parts: [{ text: '{"style":"use_choices"}' }] } },
      ],
    }),
  );
  const call = await start(
    { GEMINI_API_KEY: "fixture-only" },
    {
      authenticate: vi.fn(),
      mintVoiceToken: vi.fn(),
      chooseRepairStyle: (key, interaction) =>
        chooseRepairStyle(key, interaction, mockFetch),
    },
  );
  await error(
    await call("/conversation/repair", "POST", {
      interaction: "choice",
      transcript: "fictional private utterance",
    }),
    400,
    "INVALID_INPUT",
  );
  expect(mockFetch).not.toHaveBeenCalled();
  const result = await call("/conversation/repair", "POST", {
    interaction: "choice",
  });
  expect(await result.json()).toEqual({ style: "use_choices" });
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(String(mockFetch.mock.calls[0][1]?.body)).toContain(
    "A voice interface expected selection",
  );
});
it("uses Gemini TTS for preset prompts in regional languages when configured or as fallback", async () => {
  const wavBytes = new Uint8Array([82, 73, 70, 70]);
  const mockFetch = vi.fn<typeof fetch>(async () =>
    Response.json({
      steps: [
        {
          content: [
            {
              type: "audio",
              mime_type: "audio/wav",
              data: Buffer.from(wavBytes).toString("base64"),
            },
          ],
        },
      ],
    }),
  );
  const call = await start(
    {
      GEMINI_API_KEY: "fixture-only",
      ELEVENLABS_API_KEY: "fixture-value",
      ELEVENLABS_VOICE_ID: "fixtureVoice",
    },
    {
      authenticate: vi.fn(),
      mintVoiceToken: vi.fn(),
      synthesizePrompt: async () => {
        throw new Error("402 payment_required");
      },
      synthesizeGeminiPrompt: (key, language, prompt) =>
        synthesizeGeminiPrompt(key, language, prompt, mockFetch),
    },
  );
  expect(await (await call("/capabilities")).json()).toEqual({
    wispr: false,
    supabase: null,
    naturalVoice: true,
    conversationHelp: true,
  });
  const result = await call("/voice/prompt", "POST", {
    language: "te",
    prompt: "consent",
  });
  expect(result.status).toBe(200);
  expect(result.headers.get("content-type")).toBe("audio/wav");
  expect([...new Uint8Array(await result.arrayBuffer())]).toEqual([
    ...wavBytes,
  ]);
  expect(JSON.parse(String(mockFetch.mock.calls[0][1]?.body))).toMatchObject({
    model: "gemini-3.8-flash-tts",
    generation_config: { speech_config: [{ voice: "Sulafat" }] },
  });
});
