# Security and privacy

- Optional network recognition requires consent each consultation. Browser recognition may use its vendor’s online service. Wispr organization credentials remain server-side. Client JWTs have short expiry and are held in memory.
- The browser keeps active health details in memory. IndexedDB stores only explicit saves. The application shell cache excludes API requests. The phone’s share or clipboard destination operates outside Aarika’s storage controls.
- Cloud sessions use the Supabase publishable key. Express checks the access token with Supabase Auth and forwards authorization as that user. Revocation blocks subsequent saves. Users can delete existing summaries via History. Guest transfer needs explicit confirmation.
- The API logs request IDs and coarse error codes. It omits health content, headers and raw provider responses. Responses containing health information or tokens use no-store.
- The token endpoint applies same-origin checks and an in-memory rate limit. Review assigned Wispr quotas and use distributed controls before broader exposure.
- Local summaries can be read by anyone with access to the same browser profile. Prefer temporary sessions on shared devices unless the person expressly wants a device copy.
- Obtain a provider privacy and retention review and assess applicable Indian data protection obligations before a pilot. This prototype does not establish legal compliance.

ElevenLabs speech playback accepts a locale and one preset prompt ID. The server synthesizes public interface text. Patient utterances, answers, ages and personalized readbacks stay outside this provider. The API key is server-only. Capability discovery exposes availability, and prompt generation is rate-limited. The natural voice toggle is available in the pre-check consent screen when configured.

Gemini’s optional clarification request contains a generic interaction category from a fixed enum. The API rejects extra fields. Gemini chooses from a fixed list of clarification styles. Patient text, audio, symptom details, and health outcomes never enter this path. The bundled greetings were generated from fixed UI copy.
