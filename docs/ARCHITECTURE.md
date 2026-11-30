# Architecture

`apps/web` handles presentation, voice consent, browser preferences and repository selection. React Router exposes home, settings and history. Individual assessments are transient screen state, so identifiers and descriptions stay out of browser URLs.

Get Started offers sign-in and a guest path before the check-up. The sign-in screen and Settings share the Google and password form. The Google redirect returns to `/settings` and exchanges a PKCE code. The session and verifier are scoped to the browser tab. A first sign-in opens private contact setup, and signed-in users can begin the check-up from Settings. Contact details are editable and removable in Settings and use the authenticated Data API with owner-only policies. The app does not send messages or call saved contacts.

The account-free care page keeps search location and booking selection in browser memory. A deliberate Maps link can send rounded coordinates or the entered search area to Google. The booking microphone uses browser recognition for provider names, and the user opens the selected service separately. The care page does not transfer account, symptom, or handoff data.

`packages/domain` owns extraction, deterministic steps and English handoffs. `packages/rules` contains the phrase vocabulary, warning sign list and rule metadata. `packages/localization` contains the four interfaces and fictional utterances. `packages/voice` handles local synthesis, generation-based cancellation, timeouts, browser recognition and consented Wispr streaming.

`apps/api` handles versioned REST, configuration, authenticated repository calls, centralized error handling and token minting. It serves production Vite output from port 3000. The HTTP contract is JSON and generated from the shared Zod schemas.

The service worker precaches release assets using a build hash and leaves API calls outside its cache. Guest records use IndexedDB after save confirmation. Connected records use the same structured card through REST and Supabase with an authenticated user token.

The mobile welcome design takes the single-action hierarchy, floating guide and rounded controls from the priority design reference. The original cutout uses an ivory ceramic robot with a teal face, mint eyes and a reassuring wave, generated with built-in ImageGen. The pastel accents and healthcare iconography take cues from the secondary references.

The optional guided voice mode reads localized prompts aloud, opens recognition after playback and uses the consultation reducer for both speech and keyboard replies. A symptom change returns to confirmation before updating the confirmed list. Provisional transcripts require review. Safety checks still evaluate interim and final input before routine dialogue.

Guided symptom intake keeps accepted turns in the browser until the user explicitly finishes. Browser recognition can collect multiple finalized fragments with a brief pause window. The safety gate evaluates the combined description as each fragment arrives, and the handoff still uses confirmed structured data.

Timing is associated with individual symptom codes. Ambiguous shared durations are left unresolved, and an explicit correction replaces only the named symptom’s timing. Handoffs with several concerns can store `symptomDurations` as structured quantities keyed by symptom code. Historic `duration` values remain readable, and the database rejects keys for unreported symptoms and extra fields inside each duration.
