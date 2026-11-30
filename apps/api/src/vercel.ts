import type { IncomingMessage, ServerResponse } from "node:http";
import { createApp } from "./app";
import { config } from "./config";

const app = createApp(config(process.env));

export default function backend(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const rewrittenPath = url.searchParams.get("__aarika_path");
  url.searchParams.delete("__aarika_path");

  if (!url.pathname.startsWith("/api/v1/")) {
    url.pathname =
      rewrittenPath && /^[a-z\d_/-]+$/i.test(rewrittenPath)
        ? "/api/v1/" + rewrittenPath
        : "/api/v1";
  }

  req.url = url.pathname + url.search;
  // Vercel's query getter captured the URL before the rewrite was normalized.
  delete (req as IncomingMessage & { query?: unknown }).query;
  app(req, res);
}
