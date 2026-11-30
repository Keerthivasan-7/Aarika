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

## Follow-ups that retain what the user said

- A spoken or tapped confirmation of “dep” continues directly to the safety question. A reply such as “No, it’s been two weeks” keeps both the answer and the reported duration. Aarika reads the duration back, avoids asking again, and lets the user edit the description.
- For low mood alone, rule version 1.3.0 asks about daily functioning and records that answer in the clinician handoff. Unclear speech falls back to an editable description containing what the user already shared. Speech capture, duration parsing and safety remain local to the app flow.
- Passed type checking, lint, formatting, the OpenAPI drift check, the production build, 88 automated tests and 21 mobile browser tests. The optional connected-account and screenshot cases were skipped. Compound safety replies and open-form daily-impact answers were tested in English with simulated speech. Regional-language review, clinician review and real-device voice checks remain open.

## Separate symptom timelines and targeted follow-up

- Rule version 1.4.0 captures a duration for each named symptom. A stated correction replaces the timing for that symptom alone. Ambiguous shared and conflicting timelines are left unresolved. Added fictional text coverage for English, Tamil, Telugu and Hindi.
- Guided voice reads back the separate timings, skips the duration question when all timings are known, and names the remaining symptom when one of several timings is missing. “Answer now” opens recognition immediately during playback.
- Handoffs show separate timings and remain compatible with existing single-duration records. The API rejects timings for unreported symptoms. The local PostgreSQL migration accepted an authenticated fictional handoff and rejected an unrelated symptom key and a nested transcript field. The migration was exercised in isolated PostgreSQL with local Auth stubs. The hosted database migration and connected Supabase browser test remain pending.
- Type checking, lint, formatting, OpenAPI drift verification, 93 automated tests and the production build passed. The mobile suite passed 24 cases with two optional skips. The three new browser scenarios also passed on the final build after the multilingual parser update.
- Real-phone and clinician validation remain open. Gemini continues to receive generic interaction categories. Sending patient descriptions to a model requires confirming the provider setup and data-handling terms. [Gemini API terms](https://ai.google.dev/gemini-api/terms)

## First-visit language prompt, multilingual read-aloud, and intake flow

- Added a first-visit language preference popup (`Which language do you prefer?` with English, தமிழ், తెలుగు, and हिन्दी) that remembers the user’s choice in browser storage and lets returning visitors go straight to the home screen.
- Fixed regional-language read-aloud across browser and cloud speech: allowed matching online browser voices (`localService: false`) for standard prompts and consented readbacks while keeping unconsented personalized symptom readbacks local, and added Gemini `gemini-3.8-flash-tts` (`Sulafat`) synthesis with in-memory caching on `POST /api/v1/voice/prompt` for all static UI prompts in English, Tamil, Telugu, and Hindi (with ElevenLabs preferred when available).
- Improved intake and extraction: fixed the Telugu self-attribution script typo (`నాకు`), expanded natural duration parsing (`a week`, `an hour`, `last night`, `this morning`, `eight`–`ten`), carried explicit age from initial descriptions into patient confirmation without re-asking, handled `"Yes"`/`"Not sure"` responses cleanly during intake, and clarified unclear onset replies once instead of ignoring them.
- Added `docs/PHONE_QA.md` and `AARIKA_TEST_BASE_URL` preview support in `playwright.config.ts`.
- Verified with `tsc --noEmit`, `eslint`, Prettier format check, OpenAPI drift check, `npm run build:vercel`, 101 Vitest unit/contract tests, and 28 Playwright mobile browser tests (2 optional connected-account and screenshot cases skipped).
- Known gaps: physical-phone audio/recognition evaluation across Tamil, Telugu, Hindi, and English, clinician review, and hosted Supabase migration/connected test remain pending.

## Two-step onboarding, six-language site, and global emergency access

- Upgraded the Aarika web app with a two-step first-visit onboarding flow (Welcome screen with inline SVG illustration and `"Let's Start"` -> `"Choose Your Language"` with 6 selectable native-script cards and disabled-until-selected `"Continue"`, persisted in `localStorage` and skipped for returning visitors).
- Expanded localization, contracts, and extraction rules to six languages: English (`en`), Tamil (`ta`), Hindi (`hi`), Telugu (`te`), Malayalam (`ml`), and Kannada (`kn`), with complete English fallback for any missing key and a new Supabase migration ([20261130100116_six_languages.sql](file:///C:/Projects/Aarika/supabase/migrations/20261130100116_six_languages.sql)).
- Added a sticky header with responsive `<820px` hamburger drawer, hash routing (`#/home`, `#/about`, `#/services`, `#/features`, `#/contact`), Homepage hero/feature cards/trust strip/CTA banner, About/Services/Features/Contact pages with placeholder contact details, footer with non-replacement disclaimer and bottom clearance, and a fixed bottom-right red Emergency button on every screen opening a 3-step configurable emergency dialog with focus return and Escape/backdrop close.
- Applied the deep teal (`#0f6e75`), soft mint, warm orange accent, and emergency red (`#d62828`) theme with `prefers-reduced-motion` and 320px reflow support.
- Verified with `tsc --noEmit`, `eslint`, Prettier format check, OpenAPI drift check, `npm run build:vercel`, 105 Vitest tests, and 29 Playwright mobile/WCAG tests (2 optional connected-account and screenshot cases skipped).
- Known gaps: the new `six_languages` migration has not yet been applied to a live Supabase instance, and physical-phone audio/clinical review across all six languages remain open.

## Health Assessment Report additions on the report page

- Added the structured **Your Health Assessment Report** view inside [Handoff.tsx](file:///C:/Projects/Aarika/apps/web/src/components/Handoff.tsx) while preserving the existing printable **Doctor handoff card** and its save/copy/share/print controls.
- Included eight expandable/collapsible report sections (`Patient Information`, `Reported Symptoms`, `AI Assessment`, `Possible Conditions`, `AI Recommendations`, `Medication Guidance`, `Doctor Consultation`, `Warning Signs`) with smooth reduced-motion-safe transitions, a `Download Report` PDF print action, `Expand all`/`Collapse all`, loading/empty/error states, an unsaved-report exit guard for non-demo checks, the required medical disclaimer, and bottom navigation (`Start New Conversation` primary + `Back to Home` secondary + closing message).
- Preserved clinical safety boundaries: Possible Conditions and Medication Guidance never fabricate unvalidated diagnoses, confidence percentages, or medicine/dosage prescriptions.
- Verified with `tsc --noEmit`, `eslint`, Prettier format check, OpenAPI drift check, `npm run build:vercel`, 106 Vitest tests, and 30 Playwright mobile/WCAG tests (2 optional connected-account and screenshot cases skipped).

## Six-language phone milestone preview

- Deployed a Vercel preview from commit `9e3106a` and verified the app shell and JSON health endpoint in a fresh authorized session. Seven hosted mobile browser tests passed for onboarding, language switching, navigation and emergency controls, separate caregiver timelines, focused follow-up, prompt interruption, and guest configuration. These tests use simulated speech.
- Applied the timeline and six-language migrations to an isolated local Supabase stack. The authenticated test obtained consent and saved, read, and deleted fictional timeline handoffs in every supported language. All 13 ownership and RLS checks passed. No hosted database was modified.
- Added `docs/PHONE_QA.md` for Android and iPhone sessions and a repeatable scoring sheet. The remaining milestone is a real participant completing the caregiver scenario without coaching. Clinician review and physical-phone speech checks remain open.


## Google sign-in and account contact details

- Settings supports Google PKCE sign-in alongside password sign-in. On the first authenticated visit, contact setup asks for a mobile or WhatsApp number, a primary emergency contact, and an optional second contact. The form checks formatting and duplicate numbers and lets the account owner edit or remove saved details.
- Contacts are separate from consultation history and stored behind owner-only Supabase policies. Settings copy is available in all six interface languages. The account flow does not send calls or messages.
- Type checking, lint, formatting, OpenAPI verification, the Vercel build, 106 automated tests, 11 mobile browser tests, and 22 isolated Supabase policy assertions passed. The browser test simulated the OAuth provider and exercised the PKCE redirect and contact setup. The real local Supabase API accepted a signed-in contact save, read, edit, and removal. The hosted Google provider, migration and live sign-in still need configuration and verification.

## Voice responsiveness, check-up branding, numeric age, and UI polish

- Redesigned the custom Aarika SVG emblem in [Shell.tsx](file:///C:/Projects/Aarika/apps/web/src/components/Shell.tsx) and displayed the Aarika brand mark next to Back throughout active check-up steps.
- Added an animated speaking stage (concentric ripple rings and 7-bar animated waveform) in [App.tsx](file:///C:/Projects/Aarika/apps/web/src/app/App.tsx) and [styles.css](file:///C:/Projects/Aarika/apps/web/src/styles.css) for both Wispr audio capture and browser recognition while keeping reduced-motion safeguards intact.
- Replaced the Age `<select>` dropdown with a direct numeric input (`<input type="number" min={0} max={120}>`) plus an optional `"Under 3 months old"` checkbox when `0` is entered and live age-group feedback across all six languages.
- Changed default voice playback speed to `1.1` (range up to `1.5`), pre-warmed browser voice lists, shortened speech silence cutoff to `1.1s` with immediate finish on completion phrases, tightened AI repair timeouts (`1.4s`–`1.5s`), and added client-side and server-side prompt audio caching and in-flight deduplication for rapid multilingual replay.
- Refined the UI across [styles.css](file:///C:/Projects/Aarika/apps/web/src/styles.css) and [index.html](file:///C:/Projects/Aarika/apps/web/index.html) with cohesive elevation tokens, tactile primary/option surfaces, tabular numerals on counters/numbers/metadata, accented transcript cards, focus states, and full Indic script heading line-height adjustments across Tamil, Telugu, Hindi, Malayalam, and Kannada.
- Verified with `tsc --noEmit`, `eslint`, Prettier format check, OpenAPI drift check, `npm run build:vercel`, 106 Vitest tests, and 32 Playwright mobile/conversation/account/WCAG browser tests (2 optional connected-cloud and screenshot cases skipped).
- Known gaps: physical-phone voice recognition timing and audio playback responsiveness across all six languages remain to be tested on real devices.

## Nearby hospitals, voice-assisted booking, and Google sign-in access

- Home and Services link to **Find care nearby**. Guests can search Google Maps using approximate browser location, a city or PIN code, or Maps' nearby search. Location permission is requested only on tap. The search location stays in browser memory until the user opens Maps.
- Voice or touch selects a hospital phone desk through Maps, ORS outpatient booking, or Practo. A separate tap opens the option. Availability and confirmation belong to the provider. All six interface languages include the new flow. Direct booking requires provider access such as the Practo Partner API.
- Home links to Settings for Google sign-in when Supabase is configured. The hosted Supabase project redirects to Google for the local and production sign-in URLs, and its public schema and migration history are empty. Live use requires applying the existing migrations, configuring Vercel, and verifying the Google callback with a real account.
- Type checking, lint, formatting, OpenAPI drift verification, the Vercel build, 106 automated tests, and 35 mobile browser tests passed. Two optional browser cases were skipped. The browser checks covered fictional Google OAuth, approximate location, denied location, and fictional voice selection. Physical-phone speech and real provider booking remain unverified.

### Production release

- Applied all four repository migrations to Supabase project `fypkczgcwaqynsxpysqg` and verified that their recorded versions match the repository. All nine Aarika tables have row-level security. The live Data API rejected a guest request to read account contacts.
- Added the Supabase URL and publishable key to the Vercel production environment. Vercel deployment `dpl_HGjnhaA4ohnv3ZSK3Bz5JjizB7sk` is live at `https://aarika-two.vercel.app`. The production API health and capability checks passed, as did nearby hospital search and ORS selection using fictional location and speech.
- Set the Supabase Auth site URL to the production domain and allowed the exact production and local Settings callbacks. Verified that live Google sign-in starts PKCE and that a simulated cancellation through the hosted Supabase callback returns to production Settings and shows the retry message. A successful real-account callback and contact save remain unverified in production.

### Hosted cloud history diagnosis

- Production advertises a connected Supabase project, but a normal History request returns `400 INVALID_INPUT` before authentication. The Vercel request helper retains the original rewrite query and its internal routing parameter after Aarika normalizes the URL. The local fix lets Express parse the normalized query and keeps strict validation of caller parameters.
- The regression reproduced the hosted `400` before the fix and now reaches authentication for a valid History query while rejecting duplicate offsets. Type checking, lint, formatting, OpenAPI drift verification, the Vercel build, 107 automated tests, and 11 relevant mobile browser tests passed. Production deployment and an authenticated live save remain pending.

## Google-only login screen and profile page

- Replaced the in-flow sign-in panel with a full-screen **LoginPage** (`apps/web/src/components/LoginPage.tsx`): split layout with an animated teal brand panel (decorative SVG circles, feature highlights) on desktop and a card form panel on all sizes. Shows only the **Continue with Google** button (no email/password). Includes a "Continue as guest" fallback below a divider, an error state, and a privacy disclaimer.
- Added a **ProfilePage** (`apps/web/src/components/ProfilePage.tsx`): displays the signed-in user's Google avatar (or initials fallback), name, and email, then three action cards — Start health check (teal primary), History, and Settings — plus a sign-out link at the bottom.
- **"Get Started"** on the homepage now routes to `LoginPage` for unauthenticated users and directly to `ProfilePage` for authenticated users (profile panel replaces the old signIn → consent shortcut).
- Added `login-page`, `google-signin-btn`, `login-brand-panel`, `profile-page`, `profile-action`, `profile-avatar` and related CSS (~400 lines) to `styles.css` matching the existing elevation tokens, brand teal, and reduced-motion safeguards.
- Removed unused `LogIn` icon and `SignInForm` import from `App.tsx`; `SignInForm` remains available but is no longer used in the main app flow.
- Verified with `tsc --noEmit`, `eslint`, `npm run build:vercel`, and 107 Vitest tests (all passing).
