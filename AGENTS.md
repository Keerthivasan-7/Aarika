# Aarika repository instructions

Aarika is a mobile-first healthcare navigation and communication prototype. Preserve the account-free path from concern to clinician handoff.

- **Safety.** Read `docs/SAFETY.md` before modifying extraction, questions or outcomes. Run safety checks before routine questions, keep emergency outcomes sticky and send uncertain cases to conservative guidance. Exclude diagnoses and medication advice.
- **Architecture.** Keep browser-compatible rules in `packages/domain` and rule data in `packages/rules`. Keep translations in `packages/localization`. Read `docs/ARCHITECTURE.md` before changing boundaries. Use TypeScript strict mode with small modules.
- **Contracts.** Modify `packages/contracts` with the REST surface, regenerate the OpenAPI file with `npm run contract:generate` and update contract tests. Preserve language-neutral JSON.
- **Privacy.** Store health details only after an explicit user action. Never add raw audio, raw transcripts, health information in URLs or logs, secrets, or real health fixtures. Avoid remote dashboard-only changes.
- **Database.** Create migrations through the Supabase CLI. Use least privilege, caller context and RLS. Run authorization tests locally. Production deployments and remote database writes require authorization.
- **Verification.** Run typecheck, lint, formatting verification, `npm test`, the production build and relevant Playwright cases. Record results and known gaps in `PROGRESS.md`. Label simulated scenarios as fictional.

When the user invokes `/graphify`, use the graphify skill before other work.
