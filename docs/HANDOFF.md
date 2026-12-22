# MyCompass | Handoff for the next session

Written 21 December 2026. Read this first, then `01_PRD.md` (v1.19), `BUILD.md`, `docs/02_Architecture.md` and `reference/`.

## What the product is
A private, voice-first six-chapter reflection app. The person confirms what they recognise, reads a full web review, and may generate three documents (My Base, My Focus, My Strategy). The critical property: a corrected meaning stays corrected on every screen and device.

## Decisions already made by the owner
| Topic | Decision |
|---|---|
| Model hosting | **Option B**: our own EU GPU server runs an open-weight LLM and faster-whisper. No third-party AI APIs. |
| Privacy promise | Stories processed only on our server, encrypted at rest, audio deleted right after transcription, no third-party AI. (The earlier on-device idea was dropped.) |
| Stack | TypeScript, React (Vite), **Capacitor 8** for iOS, Android and web. Fastify server, Postgres. Expo and Flutter were considered and rejected for the POC. Revisit Expo before a polished store release. |
| Browser scope | The **whole conversation** must work in a browser, not only the review. |
| Dec 23 | A desirable POC date, not a deadline. Target: chapters A to C with the real model, plus D on the seeded Ruth journey, on **fictional data**. |
| Real participants | Only after the privacy notice and the distress procedure are approved. |
| Models | Commercially usable licences only. Therapy-tuned candidates (PsyCoPref, PsyLLM, EmoSApp) are out: non-commercial or research-only licences. Shortlist for a blind test: Qwen, Gemma, Phi-4-mini. Owner and one founder score blind on the Ruth journey. |
| Cost | Cheapest possible. POC runs the model on the owner's Mac with Ollama. Rented EU GPU, started on demand, only for real participants (about $30–90 estimated). |
| Publisher | Individual, so far. Store release comes later. |
| Sign-in | Invite-only email link, plus a fixed reviewer account for store review. No domain yet, so Gmail SMTP for the POC. |
| Fonts | Self-hosted (done through `@fontsource-variable/*`). |
| Android | No physical phone. Emulator only, so the microphone cannot be tested properly. |
| Distress | Pause coaching, show help resources, no automated counselling. A qualified person approves the wording. Not yet arranged. |
| Data | Participant only. Facilitator with consent. Retention: 90 days after the 30-day follow-up. Export on request, handled manually. GDPR design, 18+, English. |
| Living Portrait | Use the existing mascot and icons for the pilot. No generated artwork. |
| Open decisions 12.3–12.7 | Use `reference/07_Reference_Outputs_v3.md` as the spec for the documents. |

## What exists in the repo
- `package.json` (npm workspaces), `tsconfig.base.json`, `.gitignore`. The folder is not a git repository.
- `packages/shared`: chapter and artifact names and status types.
- `apps/server`: Fastify, PGlite (embedded Postgres, data in `apps/server/.data/`), invite-only email-link sign-in (links are single-use, 15 minutes), a fixed reviewer account (`REVIEWER_EMAIL` and `REVIEWER_CODE`, route off if unset), bearer-token sessions, versioned draft saves (stale write gives 409 and the rejected text is kept in `draft_conflicts`), idempotent Send by request ID, and `GET /workspace`. Fixtures: `SEED_FIXTURES=1` creates Ruth, Sam and a reviewer on `example.test`. Conversation (BUILD.md item B, partly): Send stores the answer, then asks a `ReflectionAdapter` once (fixture adapter by default; set `OLLAMA_MODEL`, and optionally `OLLAMA_URL`, to use `OllamaReflectionAdapter` in `src/ollama.ts`: design prompt from `src/prompt.ts`, JSON-constrained output, invented quotations rejected, one retry, reflection left pending on failure) and stores one reflection plus proposed discoveries; `POST /discoveries/:id/review` (confirm, edit, reject with revisions), `GET /summary-inputs` (confirmed and revised only), `POST /journey/pause`. The model can only propose; the server sets every status. Chapters (BUILD.md item C, server side): `src/chapters.ts` has `GET /chapters`, `POST /chapters/:chapter/confirm` (explicit completion, in order, reports unresolved discoveries), `POST /journey/pause`, `POST /journey/wrap-up` (only while Life Vision is next, after chapters 1 and 2), `POST /journey/resume`, and `GET`/`PUT /portrait`. Drafts and sends are accepted only for the active chapter of an in-progress journey. The interim portrait is a placeholder that joins kept discovery wording; the model does not write it yet. Review and documents (BUILD.md item D, server side): `src/reviews.ts` (`POST /review/start`, `GET /review`, `PUT /review/passages/:chapter`, `POST /review/confirm`, `POST /review/refresh`) and `src/documents.ts` (`POST /documents/generate`, `POST /documents/jobs/:id/retry`, `GET /documents`). A review is a snapshot of kept wording. Confirm needs the current version and a review that still matches the kept discoveries. One job per confirmed revision (double tap makes one job), all three documents publish together or not at all, a job whose source moved is discarded, and a kept discovery that changes after confirmation marks the review and its document set out of date. `refresh` makes a new revision and keeps passage edits for chapters whose source did not change. `src/generator.ts` is a fixture that only rearranges confirmed wording; the model generator is not written. Fixture `ruth.done@example.test` has all six chapters finished. Client screens: `ReviewView.tsx` (story, per-chapter passages, confirm, update when source changed) and `DocumentsPanel.tsx` (create, retry, view, print all or one; out-of-date notice), shown in `Workspace.tsx` once the status is review_pending or review_confirmed. Print CSS is in `app.css` (A4, document only); checked with print media emulation in a browser, not on a printer or the PDF of a native app. Not built yet: the "skip" action, model-written documents, one-page A4 fit check. 41 tests pass, including the two-account isolation test. Mail goes to the server console only; Gmail SMTP is not wired. No conversation, model, voice or chapter logic yet.
- `eval/blind-model-test/`: runner, 15 Ruth cases and unblinding script for the model choice. Run output is in `out/`.
- `apps/client`: Vite and React shell, `tokens.css` and design images copied from `design/`, self-hosted fonts, safe-area CSS. Capacitor 8 with `ios/` and `android/` projects added. The page only checks the server health. Client now talks to the server (web only, via the Vite `/api` proxy): `src/api.ts`, email-link sign-in plus reviewer sign-in (`SignIn.tsx`), `useDraft.ts` autosave with conflict choice, `Composer.tsx` (one request ID per attempt), `Thread.tsx` (keep, almost-but, not-me), `Workspace.tsx` (chapters, pause, finish chapter, wrap-up) and `PortraitView.tsx`. Checked by hand in the browser on fixture data: sign in, autosave, Send, keep, reload, finish two chapters, wrap-up, resume. Styling is a plain first pass, not the `design/` look. Runs in the iOS simulator (iPhone 17 Pro, iOS 26.5): `npm run build:native -w @compass/client` (web build pointed at `http://localhost:8787`, then `cap sync ios`), build the `App` scheme, launch. Checked there with the reviewer account: sign-in, type, Send, reflection with Keep / Almost, but… / Not me. Server CORS allows the native app origins. The first iOS build hung on Swift package resolution until the Capacitor package had been resolved once in Xcode. Two mobile-only bugs were fixed: page padding hid the title under the notch, and fields inside small labels triggered iOS auto-zoom (keep inputs at 16px). Not done: the emailed sign-in link opens a web address, so the native app has no deep link for it yet (use reviewer sign-in on native for now); secure token storage; Android emulator; skip, voice, review and documents.
- `design/`: the original HTML prototype (about 10,300 lines in `app.html`, plus `index.html`, tokens and assets). It is the visual reference. It keeps state in `localStorage`.
- `docs/02_Architecture.md` and `docs/architecture-diagram.svg`.

Verified: typecheck, server test and client build pass. **Not verified:** the app has never been launched in a simulator or emulator.

## Environment notes
- Node 22.23. Capacitor 9 needs Node 24, so Capacitor 8 is pinned.
- Java is 11. Android builds probably need JDK 17 or newer.
- Docker and Postgres are not installed. Plan: PGlite (embedded Postgres) for local development.
- Ollama 0.40 is installed. Xcode 26.6 and an Android SDK folder exist. CocoaPods is not installed (Capacitor 8 uses Swift Package Manager).
- Mac: M1 Pro, 16 GB.

## Next steps, in order
1. **Blind model test** on the Mac with Ollama: three general models against the Ruth journey (`reference/06_Reference_User_Journey_v3.md`) and the conversation rules in `reference/08_Conversation_Design.md`. Score faithfulness to the person's words, no invented details, tentative tone, brevity (2–4 short sentences), and the correction cases. The owner and a founder score.
2. **Sign-in and saves:** PGlite, versioned writes with request IDs, two-account isolation test, fixed reviewer account.
3. **Conversation:** draft, Send, reflection, with a fixture adapter first (BUILD.md item B).
4. **Voice:** faster-whisper. Audio deleted on every path, including failure.
5. **Chapters:** state machine, pause, early wrap-up at Life Vision, interim portrait (BUILD.md items C and D).
6. **Review and documents** on the seeded Ruth journey. Idempotent jobs, retry, printing My Base on one A4 page.
7. Port the design from `design/app.html` into components. It is one large template-string file, so it needs restructuring, not copying.
8. Run the iOS simulator and the Android emulator early, to find Capacitor problems before the end.

## Open items for the owner
- Privacy notice, support contact and domain (none exist).
- Distress reviewer and pilot countries (help-line numbers).
- GPU provider (EU, data processing agreement needed).
- Apple and Google developer accounts (owner said they will create them).

## Working agreements
- Use KAI as set in the owner's global instructions. The KAI charter for this project is saved.
- KAI blocks new Markdown files in the project root. Put documents under `docs/`.
- Fictional data only until real-participant gates are met.
- The owner does not need a redone architecture diagram (said 21 December 2026). Do not offer one. If a diagram is wanted later, it should look architect-made: C4-style views, numbered flows, labelled arrows, trust boundaries.

## Blind model test result (21 December 2026)

Run `eval/blind-model-test/out/2026-12-21T17-41-17-654Z`, two raters, 15 cases per model, all 45 replies scored by both. Averages (1-5) and invented marks out of 30 ratings:

| Model | Faithful | Tone | Useful | Correction | Invented |
|---|---|---|---|---|---|
| phi4-mini | 2.53 | 2.70 | 2.10 | 2.56 | 5 |
| qwen3:4b-instruct | 2.30 | 2.57 | 2.20 | 2.11 | 16 |
| gemma3:4b | 2.17 | 2.97 | 2.10 | 2.33 | 16 |

Raters agreed on the invented mark in 30 of 45 replies. No model is selected: every one invented content, which reference/08 treats as a failure. `OLLAMA_MODEL` stays unset. `scores-founder.csv` also holds 15 rows of hand-written example replies (ignored by `reveal.mjs`).

### Interim model (owner's decision, 21 December 2026)

Use `phi4-mini`, the best of the three, so the whole system runs; look for a better model later. It did not pass the test, so this is for fictional data only. Start with `npm run dev:local` (server; sets `OLLAMA_MODEL=phi4-mini` and seeds fixtures) and `npm run dev:client`, or the `server` and `client` entries in `.claude/launch.json`. Ollama must be running. First full turn through the client worked, and the reply invented an anniversary that was not in the answer: the adapter only rejects invented quotations, not invented facts. The model is used for reflections only; documents and the interim portrait still come from fixtures.

## Pilot items added 22 December 2026

Server: `GET /chapters/:chapter` (revisit, preview), `POST /journey/onboard`, `POST /messages/:id/reflect` and `/skip`, `GET /account/export`, `DELETE /account` (cascades; export leaves out the full review, which is web-only), `POST /transcriptions` (`src/voice.ts`, `transcribe.py`; off unless `WHISPER_MODEL` is set; audio deleted before the reply), `GET /features`, SMTP sender `src/smtp.ts` (on when `SMTP_USER` and `SMTP_PASS` are set; not tried against a real mail server). The model now sees its earlier replies and skips.

Client: introduction with data explanation (draft wording, needs the owner's privacy notice), opening question with skip, chapter nav that opens finished and later chapters, chapter summary before finishing, change or reject a kept item, ask again for a missing reply, record button with level, time, stop and discard (shown only when voice is on), Your data screen, paste-the-link sign-in for phones. Microphone permission text added to iOS `Info.plist` and the Android manifest.

Voice installed 22 December (owner approved): `.venv/` (Python, `apps/server/requirements.txt`; PyAV must stay below 19) and Whisper `small.en` in `.models/`, both git-ignored; `npm run dev:local` turns it on and runs the model offline. To recreate: `python3 -m venv .venv && .venv/bin/pip install -r apps/server/requirements.txt`, then `HF_HOME="$PWD/.models" .venv/bin/python -c 'from faster_whisper import download_model; download_model("small.en")'`. A synthetic `say` recording transcribed correctly through the server (about 2.5 s; "Jo" came out as "Joe").

Not verified: a real voice, recording in any browser or phone, real email, the native builds with these screens, account deletion and download by hand in the client.

Still not built: model-written documents, interim portrait and final narrative (waits on a good enough model), the `design/app.html` look beyond chapter colours and cards, deep link and secure token storage (need Capacitor plugins), skip for a whole chapter, serious-distress procedure, hosting, store releases, landing page, sharing mockup, exercise records, success measures.
