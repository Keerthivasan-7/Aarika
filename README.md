# Aarika

**Healthcare that listens.** Aarika is a mobile-first healthcare navigation prototype for India Runs on Voice, a Scaler × Wispr Flow hackathon. Describe a concern in Tamil, Telugu, Hindi or English, confirm the details, get an illustrative next step and prepare an English summary for a healthcare professional.

**Illustrative prototype rules. Not clinically validated. Require qualified clinician review before real-world use.**

## Mobile screens

[Welcome](docs/screenshots/mobile-home.png) · [Fictional emergency](docs/screenshots/mobile-emergency.png) · [Doctor handoff card](docs/screenshots/mobile-handoff.png)

## Run

```sh
docker compose up --build
```

Open [Aarika](http://localhost:3000), then select **Try a demo**. The app defaults to guest mode and needs no account, microphone, API keys or LLM. Once the production service worker has cached the app, the guest flow and demos work offline.

For Node.js 24 development, run `npm ci` and `npm run dev`, then open the Vite URL. Run `npm run build` and `npm start` for the production build on port 3000. These commands work on Windows and Unix. A phone accessing a development machine over the LAN needs an HTTPS origin for the microphone and PWA behavior.

## Try the mobile flow

- **Chest heaviness** demonstrates interruption, India’s 108 and 112 emergency actions, and the doctor handoff.
- **Fever and headache** demonstrates symptom confirmation and follow-ups. Choose **Yes** for worsening to show the care-today outcome.
- **Mild cold** demonstrates monitoring after the fictional adult reports no warning signs, severity or worsening.
- **Recognition failure** demonstrates transcript review, a failed retry and the tap fallback.
- **Code-mixed speech** shows how configured dictionary phrases work together in a fictional utterance.

The [three-minute script](docs/DEMO_SCRIPT.md) covers the primary demonstration.

## Guided voice conversation

Start a health check, allow external voice processing, then tap **Use microphone**. On a supported phone Aarika speaks each prompt and listens after it finishes. It stays on the symptom screen across multiple replies and asks about timing when needed. Say **That’s all** or tap **Done describing symptoms** to continue. Later replies can supply an age band, confirm or correct the symptom readback, or answer a safety question. Use **Tap or type instead** to pause voice turns and keep your progress. When a matching local speech voice is unavailable the questions stay visible.

Aarika recognizes supported symptom phrases and common short replies. It asks for clarification on an unrecognized reply. For a fictional walkthrough, try “I have a cough,” then “It started two days ago,” “I also have a fever,” and “That’s all.” Regional recognition and speech quality depend on the phone and provider.

## Optional configuration

Copy `.env.example` to `.env`. Leave unused settings blank. Node reads `PORT` (defaults to 3000) and `APP_ENV` (defaults to local). Docker Compose keeps the container on port 3000.

- **Wispr Flow.** Add an approved organization-level API key as `WISPR_API_KEY`. The backend mints short-lived client tokens. Only consented microphone sessions use voice recognition. The fallback chain is Wispr Flow → browser recognition → taps or typing. The browser vendor may process speech online. Read-aloud uses matching local speech synthesis voices when available. [Wispr Flow quickstart](https://api-docs.wisprflow.ai/quickstart)
- **ElevenLabs natural voice.** Set `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` in the server’s ignored `.env`. Restart Aarika. The selected voice becomes the preferred voice for standard prompts. Start by previewing **Monika Sogam – Friendly and Reassuring**, and check pronunciation in each supported language before choosing a voice. A prerecorded Sulafat greeting is bundled for English, Tamil, Telugu, and Hindi. The browser plays personalized symptom readbacks locally. Without credentials, Aarika prefers a matching local feminine voice when one is identifiable, and otherwise uses the device’s available local voice or text. [ElevenLabs Indian voice examples](https://elevenlabs.io/india) · [Voice Library](https://elevenlabs.io/docs/eleven-creative/voices/voice-library)
- **Gemini conversation help.** Set `GEMINI_API_KEY` in the ignored `.env` to let Aarika choose a clarification style automatically when a reply is unclear. The request contains only a generic interaction category. Aarika supplies the localized words and preserves conversation context. Run `npm run voice:qa` to generate candidate phrasing variants from fictional examples for human review.
- **Supabase.** Add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Run migrations against an isolated target you control, then sign in through Settings with an existing test account. See [database setup](docs/DATABASE.md) for the local CLI instructions. Guest checks stay usable during an outage.

## Architecture

```mermaid
flowchart LR
    UI[Mobile React PWA] --> Rules[Versioned browser rules]
    UI --> Voice[Voice manager]
    Voice --> Provider[Wispr or browser]
    UI --> Device[Explicit IndexedDB save]
    UI --> API[REST API v1]
    API --> Supabase[Supabase Auth and PostgreSQL RLS]
    API --> Token[Wispr client token]
```

No analytics or tracking. Your active consultation is kept in memory. Browser and cloud storage require an explicit save, and sharing confirms before handing content to another application. Aarika persists structured data and never records raw audio or default transcripts. [Privacy and security](docs/SECURITY.md)

## Verify

```sh
npm run typecheck
npm run lint
npm run format:check
npm run contract:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The [acceptance report](PROGRESS.md) records actual results. The interface and dictionary include all four languages. Live recognition, regional speech voices and translation quality depend on the environment and require further testing. The current layout is designed for phones and centers on larger screens.

[Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Safety](docs/SAFETY.md) · [FastAPI migration](docs/FASTAPI_MIGRATION.md) · [Pitch content](docs/DECK_TEXT.md)

## Google sign-in

Configure the Google OAuth web client in Supabase Auth. In Google Cloud, add the Supabase callback URL shown by the Google provider. In Supabase Auth, set the site URL and allow the exact Aarika redirect URLs, such as `http://localhost:3000/settings` and `https://aarika-two.vercel.app/settings`. Keep the Google client secret in Supabase Auth. Apply the account contacts migration before enabling the feature in a connected deployment. Use Settings to test the first sign-in and contact form. [Supabase Google sign-in setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

When Supabase is configured, **Sign in** on the home page opens Settings, where users can continue with Google. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the server environment. A fresh database needs all repository migrations. For the connected Aarika project, the URL is `https://fypkczgcwaqynsxpysqg.supabase.co`.

## Find care nearby

Open **Find care nearby** from Home or Services. The hospital search uses approximate browser location with permission, a typed area or PIN code, or Google Maps' own nearby search. Google Maps provides the listings, directions and available phone numbers. This uses a Maps link and needs no API key. [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)

Say **Maps**, **ORS** or **Practo**, or select an option on screen, then open the selected service. Use the hospital's phone listing to call its appointment desk, ORS for participating government hospital outpatient visits in India, or Practo for participating clinicians. These services check availability and confirm appointments. Direct in-app booking would require an authorized provider integration such as the Practo Partner API. [ORS patient FAQ](https://ors.nic.in/faq.html) · [Practo Partner API](https://help.practo.com/partner-api/practo-api-program-terms-and-conditions/)

## Vercel deployment

Import the repository root as a Vercel project. The checked-in `vercel.json` builds the Vite application, publishes `dist/web`, and routes `/api/v1/*` to the Express function. The same build keeps direct visits to Settings and History and serves the service worker from the root.

A release can run in guest mode with no environment variables. For optional integrations, add the relevant server-side variables in the project’s Environment Variables settings. Keep local `.env` files out of deployment uploads.
