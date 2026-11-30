# Aarika progress

## Milestones

- Reviewed all three reference images and verified the public Scaler brief and official integration documentation.
- Built the React and Express production path, Docker startup, shared JSON contract and GitHub Actions workflow.
- Implemented four mobile interfaces, a browser-local consultation state machine, emergency guidance, structured handoff and five fictional demos.
- Implemented consented voice adapters, text and tap fallback, local speech synthesis when available and an offline app shell.
- Implemented explicit device and cloud history, consent, account sign-in, transfer and deletion. Applied and tested the checked-in migration in an isolated local Supabase stack.

## Acceptance

| Criterion | Status | Evidence |
| --- | --- | --- |
| Docker startup | PASS | Compose built the image and reported the service healthy. |
| Localhost port 3000 | PASS | Health and guest smoke tests used port 3000. |
| Zero integration variables | PASS | Health and capabilities returned guest mode. |
| Guest mode | PASS | Phone tests completed a cold consultation and deleted its local save. |
| Demo without microphone | PASS | Fictional emergency and recognition failure ran on a default browser context. |
| Four language interfaces | PASS | Mobile language switching and layout checks covered Tamil, Telugu, Hindi and English. |
| Emergency interrupts routine steps | PASS | Domain fixtures and the emergency phone walkthrough covered the override. |
| Doctor handoff | PASS | Structured fixture and browser content checks. |
| Print styling | PASS | Print media check retained the card and removed controls. |
| Voice fallback | PASS | Provider unit tests and a simulated denial in a browser. |
| Missing Supabase configuration | PASS | Credential-free API and guest browser suite. |
| Configured Supabase persistence | PASS | Synthetic local account exercised authentication, explicit consent, idempotent save, read and deletion. |
| Database authorization and RLS | PASS | Local Supabase pgTAP suite, 13 assertions. |
| Offline behavior | PASS | Service-worker control and subsequent offline reload tested in Chromium. |
| Repository secrets | PASS | Gitleaks directory scan reported zero findings. |
| Synthetic health data | PASS | All test utterances and database fixtures are fictional. |
| Simulation and real integration labels | PASS | Fictional scenarios have explicit labels. Wispr attribution appears only during an authenticated provider session. |
| Automated tests | PASS | 69 domain, component, provider and contract tests, 9 mobile browser checks, 1 connected persistence test and 13 pgTAP assertions. |
| Production build | PASS | Native build and multi-stage Docker build succeeded. |
| Known limitations documented | PASS | See README and the notes below. |
| Accessibility smoke tests | PASS | Keyboard focus, 320px reflow and automated WCAG-tagged axe rules. Full accessibility audit remains open. |
| Runtime dependency advisories | PASS | npm audit reported zero runtime vulnerabilities. |
| Live Wispr streaming and language accuracy | NOT VERIFIED | An approved Wispr API key, real devices, regional speakers and an audited provider session are required. |
| Clinical safety and translation review | NOT VERIFIED | Clinician and fluent-speaker review remain open. |
| Round-specific entry requirements | NOT VERIFIED | The public brief lists the schedule. Participant round-specific content requires verification before submission. |

## Decisions and remaining work

The layout prioritizes phones and uses a centered mobile shell on wider displays. The cloud schema includes extension tables for family profiles and preferences. The current cloud UX stores consent and structured handoffs. The rules are illustrative and cover a finite vocabulary. Provider behavior and recognition quality vary by browser. Native sharing depends on the device. The public brief does not establish Wispr API entitlement.

The next product milestone is supervised testing on real Android and iOS devices with regional-language reviewers, followed by clinician review. A desktop-specific redesign is a later pass. No production deployment or existing remote database changes were made.

## Guided conversation and natural speech

- The first mic tap enables hands-free turns. The app greets, listens, asks for context, reads back its understanding and accepts corrections before follow-ups. Exact short replies and a finite set of natural phrases drive the browser-side conversation.
- Interim and final replies run through the safety gate. Low-confidence or provisional input stays editable. A failed speech playback or denied microphone can fall back to a usable text and tap path.
- ElevenLabs is the preferred configured provider for standard prompts. A rate-limited API accepts only preset prompt IDs and a language. Personalized readbacks, guidance and patient input stay outside that provider. Local speech prefers a matching voice whose name identifies it as feminine when available.
- Verified this pass with strict type checking, lint, formatting, OpenAPI generation and drift check, 74 automated tests, 12 mobile browser tests and a production build. The opt-in screenshot case was skipped. ElevenLabs routing and fallback used simulated audio. Live provider playback, physical-phone voice quality and regional pronunciation still need review.
- Docker Desktop was stopped during this pass. The local preview uses the production Node server.
- Scope still open includes symptom-specific timing in the handoff, new clinical categories, facility discovery and calling beyond the existing emergency path.

## Voice selection and clarification

- The configured ElevenLabs voice and the published Talia voice both returned HTTP 402 for Voice Library access on the current account. Voice lookup returned missing permissions. The existing ElevenLabs setting was preserved.
- Added bundled Sulafat greetings in English, Tamil, Telugu, and Hindi. The assets contain only Aarika’s scripted UI greeting. They work without a live provider and use the app-shell cache after setup. The device voice handles uncached prompts and symptom readbacks when ElevenLabs is unavailable.
- Gemini chooses a predefined clarification style automatically after an unclear voice reply. The public endpoint accepts only a generic interaction category. The same consultation continues, with a short time limit and local fallback. Emergency checks run before this path.
- A live fictional Gemini QA run produced wording variants used to strengthen version 1.1.0 extraction coverage. A live generic Gemini repair probe returned a valid option. Typecheck, lint, formatting, OpenAPI verification, the production build, 84 automated tests, and 14 mobile browser checks passed. The optional screenshot case was skipped.
- Physical-phone listening, regional pronunciation review, and live ElevenLabs playback remain open. The native preview is serving at localhost:3000.

## Symptom intake now waits for the user

- Reproduced the premature transition with a browser test. The first recognized fragment had been treated as the end of symptom intake.
- Browser recognition now collects finalized fragments through a brief pause. Guided voice intake keeps the accepted description on screen, asks about onset when needed, and invites other symptoms. The user ends intake verbally or with the Done button. Interim fragments still reach emergency checks immediately.
- The production build, strict checks, 84 automated tests, and 16 mobile browser tests passed. The optional screenshot test was skipped. Voice browser behavior used simulated recordings. A real-phone listening and comprehension study remains open.

## Vercel release

- The Vercel build publishes the Vite app and packages the Express API as a separate Node function. The dedicated API bundle resolves shared TypeScript modules before the function runs. Direct visits to Settings and History resolve to the app shell.
- Strict type checking, lint, formatting, 84 tests, and the Vercel production build passed locally. The bundled handler returned HTTP 200 for the health endpoint with both the original route and the internal rewrite.
- The hosted release uses guest mode. Provider credentials and reference assets remain local.

## Spoken low-mood concerns and unclear intake

- Reproduced the original “dep” loop with fictional speech in Playwright. A short fragment now gets a specific clarification. A recognized depression or low-mood concern gets an immediate safety question in guided voice mode, and a negative answer continues the conversation with a question about onset.
- Added a bounded clarification for unsupported intake. Gemini can select the first clarification style from a fixed list. The request contains only a generic interaction category. After another failed reply, the user can type, select symptoms, or continue for conservative guidance.
- Rule version 1.2.0 adds low-mood and explicit self-harm phrases, a structured safety answer and emergency precedence. The English voice interaction was tested with simulated recognition. Clinical review, regional-language review and physical-phone voice checks remain open.
- Type checking, lint, formatting, OpenAPI drift verification, 87 automated tests, 20 mobile browser tests and the Vercel production build passed. The optional connected-account and screenshot cases were skipped.
