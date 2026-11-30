import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import {
  capabilitiesSchema,
  cardSchema,
  cloudConsent,
  conversationRepairRequest,
  conversationRepairResponse,
  consentState,
  errorSchema,
  historySchema,
  tokenRequest,
  tokenResponse,
  voicePromptRequest,
} from "../packages/contracts";
const ref = (name: string) => ({ $ref: "#/components/schemas/" + name });
const json = (schema: object) => ({
  content: { "application/json": { schema } },
});
const response = (description: string, name?: string) => ({
  description,
  ...(name ? json(ref(name)) : {}),
});
const body = (name: string) => ({ required: true, ...json(ref(name)) });
const secured = [{ bearerAuth: [] }];
const id = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
const errors = {
  400: response("Invalid request", "Error"),
  401: response("Invalid or missing access token", "Error"),
  403: response("Cloud consent required", "Error"),
  404: response("Resource not found", "Error"),
  429: response("Rate limited", "Error"),
  503: response("Integration unavailable", "Error"),
};
const spec = {
  openapi: "3.1.0",
  info: { title: "Aarika API", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
  paths: {
    "/health": {
      get: {
        operationId: "health",
        responses: {
          200: {
            description: "Liveness",
            ...json({
              type: "object",
              required: ["status"],
              properties: { status: { const: "ok" } },
            }),
          },
        },
      },
    },
    "/capabilities": {
      get: {
        operationId: "capabilities",
        responses: { 200: response("Configured capabilities", "Capabilities") },
      },
    },
    "/wispr/token": {
      post: {
        operationId: "mintVoiceToken",
        requestBody: body("TokenRequest"),
        responses: {
          200: response("Short-lived client token", "TokenResponse"),
          400: errors[400],
          429: errors[429],
          503: errors[503],
        },
      },
    },
    "/voice/prompt": {
      post: {
        operationId: "synthesizeGuidePrompt",
        requestBody: body("VoicePromptRequest"),
        responses: {
          200: {
            description: "Audio of a standard localized prompt",
            content: {
              "audio/mpeg": { schema: { type: "string", format: "binary" } },
              "audio/wav": { schema: { type: "string", format: "binary" } },
            },
          },
          400: errors[400],
          429: errors[429],
          503: errors[503],
        },
      },
    },
    "/conversation/repair": {
      post: {
        operationId: "chooseConversationRepair",
        requestBody: body("ConversationRepairRequest"),
        responses: {
          200: response("Clarification style ID", "ConversationRepairResponse"),
          400: errors[400],
          429: errors[429],
          503: errors[503],
        },
      },
    },
    "/consultations": {
      get: {
        operationId: "listConsultations",
        security: secured,
        parameters: [
          {
            name: "offset",
            in: "query",
            schema: { type: "integer", minimum: 0, maximum: 10000, default: 0 },
          },
        ],
        responses: {
          200: response("Page of at most 20", "History"),
          ...errors,
        },
      },
      post: {
        operationId: "saveConsultation",
        security: secured,
        requestBody: body("Card"),
        responses: {
          204: response("Saved or an identical card exists"),
          ...errors,
        },
      },
    },
    "/consultations/{id}": {
      parameters: [id],
      get: {
        operationId: "getConsultation",
        security: secured,
        responses: {
          200: response("Structured consultation summary", "Card"),
          ...errors,
        },
      },
      delete: {
        operationId: "deleteConsultation",
        security: secured,
        responses: { 204: response("Deleted"), ...errors },
      },
    },
    "/consultations/{id}/handoff": {
      parameters: [id],
      get: {
        operationId: "getHandoff",
        security: secured,
        responses: { 200: response("Structured handoff", "Card"), ...errors },
      },
    },
    "/consents/cloud": {
      get: {
        operationId: "getCloudConsent",
        security: secured,
        responses: {
          200: response("Consent status", "ConsentState"),
          ...errors,
        },
      },
      put: {
        operationId: "setCloudConsent",
        security: secured,
        requestBody: body("CloudConsent"),
        responses: {
          200: response("Consent recorded or revoked", "ConsentState"),
          ...errors,
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: Object.fromEntries(
      Object.entries({
        Card: cardSchema,
        Error: errorSchema,
        History: historySchema,
        Capabilities: capabilitiesSchema,
        TokenRequest: tokenRequest,
        TokenResponse: tokenResponse,
        VoicePromptRequest: voicePromptRequest,
        ConversationRepairRequest: conversationRepairRequest,
        ConversationRepairResponse: conversationRepairResponse,
        CloudConsent: cloudConsent,
        ConsentState: consentState,
      }).map(([name, schema]) => {
        const value = z.toJSONSchema(schema);
        delete value.$schema;
        return [name, value];
      }),
    ),
  },
};
const output = JSON.stringify(spec, null, 2) + "\n";
const target = "docs/openapi.json";
if (process.argv.includes("--check")) {
  if ((await readFile(target, "utf8")) !== output)
    throw new Error("OpenAPI spec differs. Run npm run contract:generate.");
} else await writeFile(target, output);
