# MyCompass | System architecture (proposal v0.1)

18 December 2026 · Draft for owner review · Covers Build 0.1 (POC on fictional data). Nothing here is built yet.

## 1. Decisions this rests on

| Decision | Source |
|---|---|
| Server owns state, navigation rules and generation eligibility. The model only proposes text. | BUILD.md §4 |
| Open-weight model and Whisper run on **our own server**. No third-party AI APIs. | Owner, Option B |
| Commercially usable licences only. Therapy-tuned candidates are out (non-commercial or research-only licences). | Owner, Dec 7 |
| iOS, Android and web from **one codebase**. The whole conversation works in a browser. | Owner, Dec 18 |
| Dec 23 is a desirable POC date, not a deadline. Fictional data only until privacy notice and distress procedure are approved. | Owner, Dec 18 |
| English only. 18+. GDPR design. Individual publisher. | Owner |
| Audio is deleted immediately after transcription, including on failure. | PRD §6 |

## 2. Components

```mermaid
flowchart LR
    subgraph Client["One codebase"]
        W["Web"]
        I["iOS app"]
        A["Android app"]
    end
    Client -->|HTTPS| API["App server<br/>auth, state, rules"]
    API --> DB[("Postgres<br/>encrypted at rest")]
    API --> Q["Job worker<br/>review and documents"]
    API --> LLM["Model server<br/>open-weight LLM"]
    API --> STT["Speech server<br/>Whisper"]
    Q --> LLM
    API --> MAIL["Email<br/>sign-in link"]
```

- **App server** checks ownership on every call, stores versioned saves, runs the chapter state machine and decides what is allowed next.
- **Model server** and **speech server** sit behind small interfaces (`reflect()`, `synthesize()`, `transcribe()`), so any model can be swapped without touching the app.
- **Job worker** builds the review and the three documents. Jobs are keyed by journey and confirmed review revision, so a double tap makes one job.
- The **GPU box** runs the model and speech servers only. It holds no stored data and keeps no logs of text or audio.

## 3. Technology

| Layer | Recommended | Why | Alternative |
|---|---|---|---|
| Client | TypeScript, React (Vite), Capacitor for iOS and Android | The design in `design/` is already HTML and CSS. Reading, text zoom, keyboard access and A4 printing are native to the web. | Flutter: one codebase too, but web renders to a canvas (weaker accessibility and print), needs a full UI rewrite and a new language for you to review. |
| App server | TypeScript, Fastify | One language across client and server. Easier for you to review. | Python, FastAPI |
| Storage | Postgres | Versions, conflicts, idempotent jobs | |
| Model serving | llama.cpp server (POC on the Mac), vLLM on the rented GPU | Same OpenAI-style interface for both | |
| Speech | faster-whisper | Self-hosted, accepts the audio formats phones produce | |
| Sign-in | Email link plus a fixed reviewer account | Store reviewers cannot open an email link | |
| Hosting | One small EU VPS for app and database. GPU rented separately. | Lowest cost | |

Risk with Capacitor: Apple rejects apps that are only a repackaged website. The app needs native behaviour (microphone, secure storage, offline drafts), which this design has. Confidence: medium until a build is submitted.

## 4. Data (from BUILD.md)

Account, journey, chapter (with revisions), draft, message, discovery (proposed, confirmed, revised, rejected, with source message IDs), review revision, generation job, document. Every write carries an expected version and a request ID. A stale write is rejected and both drafts are kept.

## 5. Model hosting and cold starts

| Stage | Where the model runs | Cost |
|---|---|---|
| POC, fictional data | Owner's Mac (M1 Pro, 16 GB), about 8B-class model | €0 |
| Real participants | Rented EU GPU, started on demand | Roughly $30–90 for the whole pilot at 60–100 GPU hours (third-party prices, unverified) |

- A GPU started on demand is slow **only on the first call after idle**, while the model loads. Afterwards replies are fast until it is stopped.
- The app sends a "wake up" call at sign-in, so the model is usually ready by the time the first answer is finished.
- Idle timeout: 15 minutes, to keep cost low. Participants can be booked in groups so the GPU runs once per session day.
- A GPU provider that processes participants' stories needs a data processing agreement and an EU region.

## 6. Privacy and safety

- Promise to participants: stories are processed on our own server only, stored encrypted, never sent to outside AI services, audio deleted straight after transcription.
- No text or audio in logs or analytics. State changes are logged with IDs only.
- Account deletion inside the app (the stores require it), plus a manual export on request.
- Serious distress: fixed rules plus a model check pause coaching and show help lines for the pilot markets. Wording is approved by a qualified reviewer before any real participant.

## 7. Plan for Build 0.1

| Days | Work | Done when |
|---|---|---|
| Dec 18–19 | Scaffold, tokens and self-hosted fonts, server with sign-in and versioned saves, Ruth fixtures, blind test of three general models on the Mac | Two accounts cannot read each other's data. A model is chosen. |
| Dec 20–21 | Draft, send and reflection, voice with Whisper, chapter state machine, pause and wrap-up | One full chapter works on web and the iOS simulator |
| Dec 22 | Review and three documents on the seeded journey, Android emulator build | Edit, confirm, generate, retry, print |
| Dec 23 | POC demo on fictional data | |

Confidence: medium-low for Dec 23, because one person and I would be covering five days of work. Chapters A to C and seeded D are the target.

## 8. Open items

- **Decided 18 Dec:** TypeScript, React (Vite) and Capacitor 8. Capacitor 8 is used because Capacitor 9 needs Node 24 and this Mac has Node 22.
- Local environment: Ollama is installed (POC model server). Docker and Postgres are not, so local development will use an embedded Postgres (PGlite) behind the same SQL. Java is 11, so Android builds need JDK 17 or newer first.
- Owner: model scoring sessions, with one founder.
- Later: domain, privacy policy, support contact, store listings, qualified distress reviewer, pilot countries.
