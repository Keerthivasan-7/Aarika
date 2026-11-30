# FastAPI migration

Keep `/api/v1` and the Supabase schema stable. A future Python service can use `app/main.py` with `routers/health.py`, `routers/voice.py`, `routers/consultations.py`, `routers/consents.py`, `schemas/` and `repositories/supabase.py`.

| Express routes | FastAPI router |
| --- | --- |
| GET health and capabilities | health |
| POST wispr/token | voice |
| GET/POST consultations, and GET/DELETE by ID | consultations |
| GET consultations/{id}/handoff | consultations |
| GET/PUT consents/cloud | consents |

Map Zod enums and strict objects to Pydantic literal enums and models with extra fields forbidden. Preserve camelCase fields, nullable or omitted duration behavior, UTC timestamps, status codes and error envelopes. Validate user tokens with Supabase Auth and pass the user's JWT to PostgREST. Reuse the existing invoker RPCs and RLS policies.

Mint the same short-lived Wispr client token with a server-only organization key. Preserve rate limiting and request deadlines. Browser audio and rule evaluation stay independent of the API process. A Python port of the rules should read `packages/rules/v1.json` and run shared JSON fixtures in Pytest.

Run HTTP parity tests against both services, then switch the internal service behind the same frontend origin. Keep the Express image available for rollback until contract and local authorization tests pass.
