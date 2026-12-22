# MyCompass | Engineering brief for the first mobile release
17 December 2026 · Product scope agreed for Build 0.2. Architecture and ending details remain proposals.

**Build 0.2 delivery.** People must be able to find, install and use MyCompass from the Apple App Store on iOS and Google Play on Android in the agreed pilot markets. A beta link or submitted build alone does not meet this goal. Keep the public landing page and private online review. Make the review accessible from either app. A full browser version of every conversation is a separate estimate. The implementation framework is an engineering choice.

MyCompass is a private six-chapter conversation. The person confirms what they recognise, reviews their story and may create three portable documents. The critical engineering property is that a corrected meaning remains corrected on every screen and device.

## 1. Build sequence and acceptance

| Work | What to implement | Show at review |
|---|---|---|
| A. Workspace | Personal sign-in, user-scoped server storage, versioned saves, independent test accounts and a seeded fictional journey | Sign in twice, reopen saved text, prove a second account cannot read the first |
| B. Conversation | Separate editable draft, submitted turn and proposed discovery. Start with a fixture adapter. Support keep, correct, reject, skip and pause. | Editing a draft triggers no conversation. One Send produces one turn. Rejected wording stays out of summaries. |
| C. Chapters | Reuse the same chapter view with different objectives. Confirm discoveries separately from chapter completion. Offer progress and revisit. | Pause at chapter two, explicitly wrap up, edit the portrait, resume chapter three without losing a draft |
| D. Review and documents | Seed five confirmed chapters while building B and C. Implement the revision and generation sequence below. | Edit, save, reopen, confirm, generate, retry and print. Inspect a zero-experiment output. |
| E. Pilot services | Replace fixtures with conversation, synthesis and speech adapters. Handle unreliable connections and conflicting device edits. | Complete a new journey with unseen spoken and typed content on two devices. |
| F. Pilot release | Test mobile usability, data lifecycle, serious distress response, content quality, PDF layout and access restrictions | Product and technical owners record evidence, remaining risks and a pilot go/no-go decision. |

## 2. Chapter contract

Use one state machine with chapter-specific goals. These goals guide the model. Never require six fixed questionnaires. A person can skip sensitive topics or leave a genuine uncertainty open.

| Chapter | Information needed for an honest summary | Downstream use |
|---|---|---|
| Reality Map | Current situation, what sustains and drains energy, obligations and constraints. Broaden beyond the initial concern. | Narrative and later context |
| Personal DNA | Values, needs, strengths, beliefs and boundaries. Separate ability from enjoyment. | Optional interim portrait and My Base |
| Life Vision | Chosen horizon and ordinary day. Explore alternatives and enough across five life areas. | My Strategy |
| Strategic Choices | Compare at least two plausible paths, practical limits, reasons, trade-offs and what to set aside. | My Strategy and My Focus |
| Life Experiments | Year priorities, 90-day focus, subtraction and zero to five optional actions. For each action capture timing, observation and review. | My Focus and current priority on My Base |
| Personal Compass | Principles, corrections, unresolved questions and connections the person endorses. | Private final review, then three artifacts |

After Chapter 2, Continue opens Life Vision. Pause saves the current position. Only an explicit Wrap up for now after both confirmations creates a private, editable interim portrait. Opening it never completes a chapter. Keep saved edits and resume Life Vision at the prior position. Treat ordinary pause, early wrap-up and completion as separate outcomes.

## 3. Finish states

| Event | Server condition and result | User experience |
|---|---|---|
| Confirm sixth chapter | Six confirmed chapter revisions. Create a review draft from a snapshot of eligible content. | Read a whole-life story first, then six sections. Allow leaving and returning. |
| Clarify a passage | Save draft text separately. Show revised passage and affected connections. Do not silently rewrite an earlier confirmed discovery. | Accept or revise the change. To correct an underlying discovery, edit it explicitly. |
| Confirm review | Require current review version, no pending changes and explicit confirmation. Persist confirmation and revision atomically. | Full private review is available. Generation remains optional. |
| Create documents | Check ownership, six confirmations and the exact confirmed review revision on the server. Create one idempotent job. | Show progress. Return later if needed. No duplicate job on a double tap. |
| Job succeeds | Validate three outputs against the same snapshot. Publish together only if that revision remains current. | 01 My Base, 02 My Focus, 03 My Strategy. Open individually or as a set. No full-review export endpoint. |
| Job fails or times out | Preserve review and edits. Retain safe retry metadata. | Show what was saved and retry without repeating the journey. |
| Relevant source changes after confirmation | Preserve unaffected material and personal edits. Mark affected review and set out of date. Discard stale jobs. | Show what changed, seek fresh confirmation, then regenerate on request. Explain previously downloaded files cannot update. |
| Return | Use saved status and last position. | Unfinished work resumes in place. Confirmed work opens the private workspace. |

## 4. Suggested technical approach

Evaluate Flutter first because the existing design handoff assumes it. Validate recording, interrupted transcription, secure resume, accessible reading and PDF printing on both platforms before committing. Use a shared server application, relational storage and a retryable background worker. Keep model and transcription providers behind replaceable interfaces. The server owns access checks, navigation rules, durable state and generation eligibility. The model proposes text. It cannot mark a discovery confirmed, complete a chapter or publish a document.

**Minimum records**

- Account and journey with owner, active chapter, resume location, status and version.
- Chapter with ordinal, status and last confirmed revision. Draft with text, state and version, separate from a submitted message.
- Message with stable ID, submitted wording, mode and chapter. Track transcript corrections separately from the original message.
- Discovery with ID, revision, source message references, wording, type, status and optional links to other discoveries. Record confirmation of the link separately. A rejected link leaves its underlying facts available.
- Review revision with six source revision IDs, narrative, six sections and passage-level references. Clarifications target individual passages. Store confirmation time and owner.
- Generation job keyed by journey and confirmed review revision. Store document type, content sections, supporting references, selected wording and render version. Preserve user edits when refreshing unaffected sections.

**Illustrative service operations** Use authenticated requests and verify ownership on every operation. Use expected versions on writes, request IDs on sends and job keys on generation. Reject stale writes with a conflict response and preserve both drafts for recovery. Never silently overwrite.

| Operation | Inputs | Returns |
|---|---|---|
| Load workspace | Signed-in identity | Current journey, status, last position, latest version |
| Save draft / submit answer | Chapter, expected version, text, unique request ID | Saved revision or one message with a pending reflection |
| Review discovery | Discovery ID, expected revision, confirm / edit / reject | New revision and affected passages |
| Confirm chapter / wrap up | Chapter revision or explicit wrap-up event | Progress, permitted next actions, optional portrait |
| Revise / confirm review | Review revision and passage change or explicit confirmation | Updated draft or confirmed snapshot |
| Generate / retry / poll | Confirmed review ID and revision | Stable job ID, state and three document IDs when ready |
| Read / export artifact | Current artifact ID or set ID | Owner-only view or printable rendering |

**Conversation and synthesis** Give the model the current chapter goal, submitted text, recent turns, relevant accepted facts, pending questions and corrections. Ask for short conversational text plus structured candidate discoveries, evidence IDs and tentative connections. Validate IDs, ownership and state before persistence. Keep internal labels off the screen. Ask at most one question. Offer a specific connection or credible outside idea when useful. Never require an insight each turn. Use confirmed personal meaning for conclusions. Match quotations to submitted excerpts. Do not insert demo text when evidence is thin.

**Rendering** Use one confirmed snapshot and separate document templates. Reuse shared typography and accessible HTML. Generate PDFs from confirmed content and verify opening, saving and printing with both mobile operating systems. Test one-page My Base with long wording, keyboard access, text zoom, 390px mobile and A4. Never silently truncate. Keep the web review out of the product print and export actions.

## 5. Ruth as an acceptance example

The fictional participant enjoys influence at work, unplanned time with friends and being a beginner at printmaking. The job offer is one decision in that life. Run the supplied conversation as example data, then test a separate edited version.

1. With five completed chapters, confirm Chapter 6 and see one coherent narrative. No generated documents yet.
2. In a separate test branch, replace Tuesday class attendance with printing at home on Sunday. Confirm the new plan. Check the revised story, relevant summaries, current emphasis on My Base, action on My Focus and ordinary day on My Strategy. Keep the earlier class experience as history. It must not be presented as a current plan or replacement quotation.
3. Reopen on another device. Verify the corrected version, then confirm and request generation twice. Expect one current set. Change the source during a retry and verify the older job never overwrites newer work.
4. Repeat with zero experiments, no selected quotation and no interim portrait. Expect complete documents from available evidence. Repeat with unrelated unseen answers to catch scripted content.
5. Reject the idea that Ruth wants less responsibility. Verify later conversation and final outputs preserve her ambition. Check that the participant can explain a connection between identity, desired life and choice.

## 6. Before real participant data

Use fictional examples until access and privacy controls are tested. Explain processing, retention, access and data requests before collection. Keep private text and audio out of normal logs and analytics. Track state transitions using minimal identifiers. Verify sign-out, isolation between accounts, data recovery, deletion of linked data and backup handling. Decide retention and processing providers with the owner before pilot use.

Stop sends audio for transcription. Delete audio immediately after processing, including failure paths. Verify provider handling before enabling recording. Append transcript to the existing editable draft. Only Send submits it. Discard must not create messages or discoveries. Provide typing when microphone access fails. Verify no training use and provider terms before making any user-facing promises. Define a reviewed response and escalation procedure for serious distress before pilot recruitment.

**Open engineering estimates** Price model and transcription usage against a long six-chapter fictional journey. Measure latency to first useful reply, save reliability, failures and generation retries. Confirm deployment, provider retention, budget and team capacity before promising dates.

## Distribution and acceptance

Build 0.1 covers A through D with fictional data on both platforms. Build 0.2 adds E and F plus distribution. Begin store preparation during A. Product owner to specify countries, publisher and support contact. Engineering to verify account access, signing, identifiers and release automation. Check current store requirements before submission. Prepare privacy disclosures, account deletion, screenshots with fictional data, reviewer access and support links. Budget separately for review and resubmission.

Run a clean install from each live listing in each target market. Record listing URL, build, device and outcome. Verify sign-in, microphone denial with typing fallback, recovery after interruption, a correction across devices, document export and deletion. Keep a release recovery plan. Store publication requires separate authorisation.
