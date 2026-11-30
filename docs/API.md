# API

The generated [OpenAPI 3.1 contract](openapi.json) defines request and response shapes. Run `npm run contract:generate` after updating the shared schema and `npm run contract:check` to detect drift.

Use base path `/api/v1`. Health and capabilities are available in guest mode. Voice token minting is opt-in and rate limited. Consultation and consent endpoints require a Supabase access token as a Bearer token. Consultation lists return pages of up to 20 entries in reverse creation order.

A saved card contains only canonical patient, symptom, duration, answer and outcome fields. A duplicate write with the same ID and identical data succeeds without adding another record. DELETE removes the consultation with its handoff. Error bodies contain a machine-readable code.

The optional POST /voice/prompt endpoint returns MP3 audio for allowlisted, localized interface prompts. Capabilities advertises naturalVoice when the server has a voice ID and API key.

The optional POST /conversation/repair endpoint takes a generic interaction category and returns an allowlisted clarification style ID. No end-user text is accepted. Capabilities advertises conversationHelp when configured.
