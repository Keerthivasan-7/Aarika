import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from "express";
import { rateLimit } from "express-rate-limit";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { z } from "zod";
import {
  cardSchema,
  conversationRepairRequest,
  cloudConsent,
  historyQuery,
  tokenRequest,
  voicePromptRequest,
  type ErrorCode,
} from "../../../packages/contracts";
import type { Config } from "./config";
import { authenticate, RepositoryError } from "./repositories/supabase";
import { mintVoiceToken } from "./services/wispr";
import { synthesizePrompt } from "./services/elevenlabs";
import { chooseRepairStyle, synthesizeGeminiPrompt } from "./services/gemini";
const status: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHENTICATED: 401,
  CONSENT_REQUIRED: 403,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  NOT_CONFIGURED: 503,
  UPSTREAM_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
};
class ApiError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}
const fail = (res: Response, code: ErrorCode) =>
  res.status(status[code]).json({ error: { code } });
type Dependencies = {
  authenticate: typeof authenticate;
  mintVoiceToken: typeof mintVoiceToken;
  synthesizePrompt?: typeof synthesizePrompt;
  synthesizeGeminiPrompt?: typeof synthesizeGeminiPrompt;
  chooseRepairStyle?: typeof chooseRepairStyle;
};
function verifyOrigin(req: Request) {
  const origin = req.get("origin");
  if (
    req.get("sec-fetch-site") === "cross-site" ||
    (origin && URL.parse(origin)?.host !== req.get("host"))
  ) {
    throw new ApiError("INVALID_INPUT");
  }
}
export function createApp(
  config: Config,
  dependencies: Dependencies = { authenticate, mintVoiceToken },
  webRoot = resolve("dist/web"),
) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "microphone=(self), camera=(), geolocation=(self)",
    });
    if (config.mode !== "development")
      res.set(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://platform-api.wisprflow.ai" +
          (config.supabase ? " " + config.supabase.url : "") +
          "; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      );
    res.locals.requestId = randomUUID();
    res.set("X-Request-Id", res.locals.requestId);
    if (req.path.startsWith("/api/")) res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api", express.json({ limit: "16kb" }));
  const api = express.Router();
  const limit = (max: number) =>
    rateLimit({
      windowMs: 60000,
      limit: max,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: (_req, res) => {
        fail(res, "RATE_LIMITED");
      },
    });
  const protect = limit(60);
  const authorize = async (req: Request) => {
    if (!config.supabase) throw new ApiError("NOT_CONFIGURED");
    const bearer = req
      .get("authorization")
      ?.match(/^Bearer ([A-Za-z0-9._-]{1,8192})$/i);
    if (!bearer) throw new ApiError("UNAUTHENTICATED");
    return dependencies.authenticate(config.supabase, bearer[1]);
  };
  api.get("/health", (_req, res) => res.json({ status: "ok" }));
  api.get("/capabilities", (_req, res) =>
    res.json({
      wispr: Boolean(config.wisprKey),
      supabase: config.supabase,
      ...(config.naturalVoice || config.geminiKey
        ? { naturalVoice: true }
        : {}),
      ...(config.geminiKey ? { conversationHelp: true } : {}),
    }),
  );
  api.post("/wispr/token", limit(5), async (req, res) => {
    tokenRequest.parse(req.body);
    verifyOrigin(req);
    if (!config.wisprKey) throw new ApiError("NOT_CONFIGURED");
    try {
      res.json(await dependencies.mintVoiceToken(config.wisprKey));
    } catch {
      throw new ApiError("UPSTREAM_UNAVAILABLE");
    }
  });
  api.post("/voice/prompt", limit(40), async (req, res) => {
    const { language, prompt } = voicePromptRequest.parse(req.body);
    verifyOrigin(req);
    if (!config.naturalVoice && !config.geminiKey)
      throw new ApiError("NOT_CONFIGURED");
    if (config.naturalVoice) {
      try {
        const render = dependencies.synthesizePrompt ?? synthesizePrompt;
        const audio = await render(config.naturalVoice, language, prompt);
        res.type("audio/mpeg").send(audio);
        return;
      } catch {
        if (!config.geminiKey) throw new ApiError("UPSTREAM_UNAVAILABLE");
      }
    }
    try {
      const renderGemini =
        dependencies.synthesizeGeminiPrompt ?? synthesizeGeminiPrompt;
      const { audio, mimeType } = await renderGemini(
        config.geminiKey!,
        language,
        prompt,
      );
      res.type(mimeType).send(audio);
    } catch {
      throw new ApiError("UPSTREAM_UNAVAILABLE");
    }
  });
  api.post("/conversation/repair", limit(12), async (req, res) => {
    const { interaction } = conversationRepairRequest.parse(req.body);
    verifyOrigin(req);
    if (!config.geminiKey) throw new ApiError("NOT_CONFIGURED");
    try {
      const choose = dependencies.chooseRepairStyle ?? chooseRepairStyle;
      res.json(await choose(config.geminiKey, interaction));
    } catch {
      throw new ApiError("UPSTREAM_UNAVAILABLE");
    }
  });
  api.get("/consultations", protect, async (req, res) => {
    const { offset } = historyQuery.parse(req.query);
    const repo = await authorize(req);
    const items = await repo.history(offset);
    res.json({
      items: items.slice(0, 20),
      next: items.length > 20 && offset + 20 <= 10000 ? offset + 20 : null,
    });
  });
  api.post("/consultations", protect, async (req, res) => {
    const card = cardSchema.parse(req.body);
    const repo = await authorize(req);
    await repo.save(card);
    res.status(204).end();
  });
  api.get(
    ["/consultations/:id", "/consultations/:id/handoff"],
    protect,
    async (req, res) => {
      const id = z.uuid().parse(req.params.id);
      const card = await (await authorize(req)).get(id);
      if (!card) throw new ApiError("NOT_FOUND");
      res.json(card);
    },
  );
  api.delete("/consultations/:id", protect, async (req, res) => {
    const id = z.uuid().parse(req.params.id);
    if (!(await (await authorize(req)).remove(id)))
      throw new ApiError("NOT_FOUND");
    res.status(204).end();
  });
  api.get("/consents/cloud", protect, async (req, res) =>
    res.json({ granted: await (await authorize(req)).consent() }),
  );
  api.put("/consents/cloud", protect, async (req, res) => {
    const { granted } = cloudConsent.parse(req.body);
    res.json({ granted: await (await authorize(req)).setConsent(granted) });
  });
  app.use("/api/v1", api);
  app.use("/api", (_req, res) => {
    fail(res, "NOT_FOUND");
  });
  app.use(
    express.static(webRoot, {
      index: false,
      setHeaders: (res, path) => {
        if (path.includes("/assets/") || path.includes("\\assets\\"))
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        if (path.endsWith("sw.js")) res.setHeader("Cache-Control", "no-cache");
      },
    }),
  );
  app.get(["/", "/history", "/settings"], (_req, res) =>
    res.sendFile(resolve(webRoot, "index.html")),
  );
  app.use((_req, res) => {
    fail(res, "NOT_FOUND");
  });
  const handle: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    let code: ErrorCode = "INTERNAL_ERROR";
    if (err instanceof ApiError) code = err.code;
    else if (
      err instanceof z.ZodError ||
      err?.type === "entity.parse.failed" ||
      err?.type === "entity.too.large" ||
      err instanceof URIError
    )
      code = "INVALID_INPUT";
    else if (err instanceof RepositoryError)
      code =
        err.reason === "auth"
          ? "UNAUTHENTICATED"
          : err.reason === "consent"
            ? "CONSENT_REQUIRED"
            : "UPSTREAM_UNAVAILABLE";
    else if (err?.code === "ENOENT" || err?.status === 404) code = "NOT_FOUND";
    if (status[code] >= 500 && code !== "NOT_CONFIGURED")
      console.warn(
        JSON.stringify({
          event: "api_failure",
          requestId: res.locals.requestId,
          code,
        }),
      );
    fail(res, code);
  };
  app.use(handle);
  return app;
}
