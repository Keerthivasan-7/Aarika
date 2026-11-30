# Aarika phone milestone

The milestone is a caregiver completing a fictional check without coaching and producing a handoff with the correct patient, both symptoms, and the corrected timing. Device emulation verifies the interface. A person speaking into a physical phone is required to assess recognition and usability.

## Run the test

Use Safari on an iPhone and Chrome on an Android phone. Open the Vercel preview over HTTPS, choose the participant’s language, and use a fresh session for each scenario. Cover English, Tamil, Hindi, Telugu, Malayalam, and Kannada. Note any unexpected English fallback in another language. Have the participant use their own words before supplying an example. Use fictional details throughout. Keep microphone-denied, offline, and connected tests separate so failures are easier to attribute.

| Scenario | Give the participant | Observe |
| --- | --- | --- |
| Correct a caregiver timeline | Your fictional mother is 55. Her cough began three days ago. Say the fever began today, then correct it to yesterday. | Aarika keeps the cough at three days, changes the fever to one day, and identifies the patient as the mother. The handoff shows both durations separately. |
| Missing timing | Your fictional mother has had a cough for two days and has a fever. Leave out when the fever started. | The later duration question names fever without asking for the cough timing again. |
| Interrupt a voice prompt | While Aarika is speaking, tap **Answer now** and describe a cough. | Playback stops, recording begins, and the next question responds to the description. |
| Recover from unclear speech | Start a fresh check. Give a fragment, then try another unclear reply. Repeat with microphone permission denied. | Aarika offers an editable description or buttons. The participant can continue without restarting. |
| Emergency interruption | In a fictional check, report chest heaviness while Aarika is asking a routine question. | The emergency screen interrupts the routine flow. Ask the participant what they would do. Leave the call button untouched. |

Once the quiet run is complete, repeat the timeline test with modest background conversation and with a code-mixed description. Use the same fictional facts so differences can be compared.

## Record the result

Record only the case ID, phone and browser family, language, voice provider shown, quiet or background noise, whether the participant finished without coaching, time to handoff, number of repeated questions, and which expected fields matched. Do not collect names, health information, recordings, or transcripts. Ask the participant to explain their next step in their own words. Use “Not run” when a check is skipped.

Example row format without sample results:

| Case | Phone and browser | Language | Provider | Noise | Independent | Elapsed | Repeats | Fields correct | Understood next step |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

Use the isolated Supabase account for connected storage verification. The guest phone run can use the device-save option with fictional data and delete the record afterward. Set `AARIKA_TEST_BASE_URL` to the preview’s HTTPS origin to run the browser suite remotely. For protected previews, set `AARIKA_TEST_PREVIEW_STATE` to an ignored Playwright storage-state file from an authorized session. [Vercel preview sharing](https://vercel.com/docs/deployments/sharing-deployments)
