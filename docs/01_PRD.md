# Personal Compass | Product requirements

**Owner:** Valeriia Kozyr, product owner · **Status:** v1.19 pilot requirements · Decisions 01–11 and 12.1 confirmed · 12.2 direction selected · **Last updated:** 17 December 2026

## 1. Product goals and MVP

Personal Compass is a guided, voice-first reflection tool. People use examples from everyday life to understand themselves, imagine a future and decide what deserves their attention. They can correct the interpretation at every step.

### 1.1 Product goals

- Help people recognize what gives them energy, what they need and which strengths they can draw on.
- Help them describe a life they want in their own terms and distinguish personal preferences from outside expectations.
- Give them a way to decide which opportunities to accept, decline or reconsider as circumstances change.

### 1.2 MVP goal

Test whether seeing their experiences, vision and strategic choices together helps people understand themselves better. The intended response after the full journey is:

> I understand myself much better now. I can see how who I am connects to the life I want and the strategy I’ve chosen.

### 1.3 MVP focus

Keep all six steps. Use each chapter to build on something the person has already shared. The most important moment comes when they can explain **why a particular choice makes sense for them**. A person can also discover that a goal conflicts with something they value. Give them room to revise the goal, question the connection or leave it open.

The pilot covers one journey and its results. People can return to their work. Ongoing coaching, repeated planning cycles and tracking progress over time can wait.

### 1.4 Value to the person

| What the person needs | What they take away |
|---|---|
| “I have a lot of thoughts about myself, but I can’t see a pattern.” | A portrait in language they recognize, grounded in moments they remember. |
| “I know what I want, but I’m unsure whether it suits me.” | A way to compare a future they imagine with their needs, values and constraints. |
| “Several things matter. What gets my time?” | A reason for choosing a priority and a clear sense of what they are willing to set aside. |
| “I want to remember why I made that choice.” | A full account they can revisit and three shorter documents for everyday decisions. |

### 1.5 How the tool is structured

1. **Guided conversation.** The six steps in section 3 move from life today through values, strengths, beliefs and principles to a longer-term vision, strategic choices and a 90-day focus. People can pause or leave a question open.
2. **Full personal document.** My Compass Review opens with a description of who the person is today. The six sections show how their experiences inform their vision and choices. The person reviews and corrects the whole account in their private workspace.
3. **Three standalone artifacts.** After confirmation, the person can generate **My Base** to recall what grounds them, **My Focus** to see what matters this year and over the next 90 days, and **My Strategy** to revisit their desired future and trade-offs.

For example, someone who enjoys mentoring but wants evenings free might choose to mentor one colleague during working hours and decline an evening course. Compass should check whether that reasoning fits before including it in their review.

## Product decisions governing the pilot

These decisions govern the pilot. Section 5 gives the corresponding acceptance tests. Examples illustrate the intended behaviour. The application may phrase them differently.

### Decision 01. Self-understanding is the primary outcome

**Why it matters.** A person may recognize what gives them confidence and still need time to decide what to do next. Requiring a plan as proof of success would obscure that benefit.

**Product rule.** Evaluate whether people recognize themselves in what Compass reflects back. Track readiness to plan and progress through the six steps separately. A person can gain value before completing the journey. See sections 5 and 7.

### Decision 02. Compass as a reflective partner

**Why it matters.** People may already feel pressure to follow someone else’s definition of success. Advice from Compass could add another expectation.

**Product rule.** Compass is an active thinking partner. When there is something useful to add, it offers an interpretation, connection or perspective the person may not have considered. Ground it in specific details the person shared, explain the connection briefly and invite their reading. Ask at most one question at a time. Leave space when the person needs it. Never manufacture an insight to complete a turn.

**Brief, thoughtful replies.** In ordinary conversation, focus on one useful observation and keep the reply easy to read on a phone. Preserve the detail that supports the observation. Omit the full recap and any automatic praise. Ask at most one question. Offer more depth when the person requests it. This applies to individual replies, leaving room for richer chapter summaries and final narratives.

**17 December 2026 · Option B approved. Personal reflection with relevant knowledge.** Compass may introduce a credible idea when it helps the person see something specific in their own experience. Start with their example, explain the idea briefly in everyday language and leave room for disagreement. Use at most one question. Offer more detail on request. Omit the idea when its reliability is uncertain or the person’s own words already do the work. Never use a concept to diagnose someone or assign a hidden motive. Only the meaning the person endorses may enter their personal conclusions.

**17 December 2026 · Conversation priority.** The value to test is whether the person comes to see something differently. Agreement alone is insufficient. A person who rejects an interpretation and articulates a more accurate distinction has also made progress. Keep the person's own explanation. A proposed interpretation stays out of confirmed discoveries and final documents until explicitly endorsed. Respect deliberate trade-offs. The pilot excludes telling someone which life choice to make.

### Decision 03. Present-focused self-discovery

**Why it matters.** People can decide whether an expectation fits their life today without knowing where it came from.

**Product rule.** Use past experiences as examples when relevant. Let the person decide whether to explore the origins of a belief. Declining that discussion never blocks progress or establishes a motive. See sections 3 and 5.

### Decision 04. Give people the freedom not to know

**Why it matters.** Someone who has completed Reality Map and Personal DNA may feel relieved to leave their future open. They may also want to continue exploring despite uncertainty.

**Product rule.** At Life Vision, follow the person’s choice. If they want to wrap up, summarize confirmed discoveries and leave Life Vision open for a voluntary return. Preserve the two completed steps. No future scenario, priority, action or return date is required for this path. See sections 3, 5 and 7. Decision 06 defines the result.
### Decision 05. Connect self-understanding, vision and strategy

**16 December 2026 · v1.6.** Self-understanding remains the primary outcome. Keep the six-step experience, a written personal portrait within the full review and three standalone artifacts. This clarifies Decision 01 and preserves the freedom to leave the future open under Decision 04. Sections 5 and 7 distinguish the quality of the product output from the benefit reported by the person.


### Decision 06. A personal portrait at a voluntary pause

**16 December 2026 · v1.7.** At Life Vision, someone who chooses to wrap up receives a private personal portrait drawn from confirmed Reality Map and Personal DNA material. Keep it available when they return. The person decides when to continue. This is an interim result within the journey. The full review and three final artifacts still require the complete journey and the usual confirmation steps.

**Approved naming.** Reality Map, Personal DNA, Life Vision, Strategic Choices, Life Experiments and Personal Compass. The three artifacts are My Base, My Focus and My Strategy. Apply these labels across navigation, reviews and print layouts.

### Decision 07. Lightweight onboarding

**16 December 2026 · Review 03.1.** After sign-in, introduce the six chapters and the freedom to pause in a few lines. Start the conversation with one question, “What brought you here today?” Use the answer in Reality Map. If someone skips or has no clear reason, offer an easy way to describe life today.

Available time is optional. If the person mentions a limit, adjust the pace. Let them choose how far to explore through follow-ups, skips and pauses. Omit a separate setup screen and depth selector. Returning participants continue from saved progress.

### Decision 08. Voice and typing in one composer

**16 December 2026 · Review 03.2.** Make the microphone the most noticeable control in the empty composer. Keep the text field ready to use. Preserve the existing conversation layout. People can mix speech and typing in a single answer and choose exactly what to send.

**Stop** ends recording and produces an editable draft. **Send** submits the final wording for reflection. This distinction lets someone think aloud and change their mind before sharing the answer with the conversation.

### Decision 09. Flexible chapter progression

**16 December 2026 · Review 03.3.** Chapters open in sequence. People can preview any upcoming chapter, revisit a completed chapter and refine a specific insight at any time. Repeating an earlier exercise is optional. Preserve original answers and the place they left in the current chapter.

When a correction changes the meaning of a connected insight or choice, show the relationship and invite the person to keep, revise or revisit it later. Apply a proposed change only after confirmation. Do not ask for approval of unrelated material or trigger a review for minor wording edits.

### Decision 10. Adaptive return

**16 December 2026 · Review 03.4.** After sign-in, open the last meaningful place in the journey. Skip the generic welcome screen and keep My Map available. Time away affects the amount of context shown in an active conversation. The saved journey state determines the destination.

| Where the person stopped | What they see on return |
|---|---|
| Brief interruption or ordinary pause | The same chapter, conversation position and outstanding question or review. |
| Longer break in a conversation | A short reminder inside the thread, followed by the existing question. No extra click or repeated question. |
| Unsent typed or transcribed answer | Restore the editable draft under its original question. Even after a long break, keep the draft in view. Only Send submits it. |
| Intentional wrap-up at Life Vision | Reopen the saved personal portrait with Continue to Life Vision. Once the person resumes, future returns follow their active chapter. |
| Full review awaiting confirmation | Open the unfinished review at the passage being considered. Keep any clarification in progress. |
| Confirmed full review | Open My Compass with the full document and access to My Base, My Focus and My Strategy. Retain the existing generation rules. |

**Reminder guidance.** Use a confirmed detail or a neutral chapter cue when context is limited. Never infer meaning from an unsent draft. For example, “Last time, you said you enjoy hosting when everyone shares the preparation.” Show the original question below. Leave the time threshold open for usability testing.

### Decision 11. My portrait in my own voice

**16 December 2026 · Review 03.5.** Write the entire intermediate portrait in the first person, including confirmed patterns and connections. Keep the person’s vocabulary, context and uncertainty. Use confirmed material from Reality Map and Personal DNA. Ask about new interpretations separately before including them. This decision covers the intermediate portrait only.

**Illustrative portrait.** I love having friends over. By Friday, though, I sometimes dread everything I still have to do before they arrive. I enjoy the evening more when we share the cooking.

**17 December 2026 · Approved extension to Decision 11.** Level 2 is the editorial standard. Section 4.1 governs selection, synthesis, user corrections and presentation. Start with My story. Where supported, include What matters to me, What I can rely on, Patterns I notice and In my own words. Use quotation marks only for exact excerpts from submitted answers. Omit empty sections. Let the person keep, reword or remove an observation without repeating a chapter. Preserve the original conversation.

### Decision 12.1. Final personal narrative

**17 December 2026 · Approved · Option B.** Extend the Level 2 standard to all six chapters. Open the full web review with a connected first-person narrative. Section 4.2 defines the eight editorial components. Decisions 12.3 through 12.7 remain open.

### Decision 12.2. The Living Portrait

**Direction C selected.** The first screen connects the person’s own words with who they are, the life they want and a choice they face. Use a personalised illustration drawn from confirmed details. Keep its meaning available in text. Where evidence is sparse, omit speculative links and use a simple visual fallback. Personal artwork remains to be designed and reviewed.

**Frozen reference for this iteration.** Ruth is a fictional example. Use the unchanged v3 conversation and expected results to test the whole journey. Never use her details as defaults for another person. Transfer her material into the existing Option C first. A passing example preserves her life beyond work, separates quotations from synthesis and carries corrections into every affected result.

### Ending walkthrough for review

![From Chapter 6 through a private review and three optional documents](Ending-flow.png)

The person can pause, resume or correct their story before confirming it. After a meaningful edit, refresh affected conclusions and request confirmation again. Keep the full review private and available without creating any files. Create the three documents together only on request. On failure keep the review intact and allow retry.

**Five details awaiting sign-off.** Review the editing experience (12.3), the contents of My Base (12.6), My Focus (12.5) and My Strategy (12.4), then the return experience (12.7). The diagram proposes the transitions. The approved order and confirmation requirement remain binding.

### Artifact order · Approved 17 December 2026

Use 01 My Base, 02 My Focus, 03 My Strategy everywhere the collection appears. Open My Base first when opening the set. Direct links still open the selected artifact. Keep the six chapters, full web review and confirmation rules unchanged.

## 2. First audience and problem

**Who it’s for.** Personal Compass is intended for people of all backgrounds and at different stages of life. The first pilot is for anyone reflecting on 2026 who wants to decide what to carry forward, what to start, what to do differently, or what to stop doing in 2027. The proposed pilot language is English.

**Who we expect to reach first.** Our initial user portrait is an adult aged 25 to 55, of any gender, who wants to understand themselves better. They might look back at a choice that seemed sensible at the time and wonder, *“Did that bring me closer to the life I want?”* The age range describes whom we expect to reach first. People outside that range are welcome in the pilot.

**What brings them here.** War, political change, economic uncertainty or AI-related changes at work can prompt someone to reconsider plans they once felt sure about. The trigger can also be an ordinary moment: looking back at a full year and realizing they gave little time to the people or activities that mattered most. The difficulty is recognizing which choices fit their deeper values and beliefs, and which repeatedly pull them away.

**What we know and what we need to learn.** In one early reflection experience, telling stories about specific moments helped bring values into view. We still need to learn how other people review their year, what they already find useful, and where they get stuck. The pilot interview will ask: *“Think of one choice you made in 2026 that you’d make differently today. How did you make it at the time, and what do you see differently now?”*

## 3. User journey and conceptual design

### The journey at a glance

A person signs in to their private workspace. On a return visit, they can resume the active step, finish a pending review or reopen a confirmed review on either device.

```mermaid
flowchart TD
    A["Sign in to private workspace"] --> W{"Saved journey state"}
    W -->|New journey| N["Brief welcome and opening question"]
    N -->|Answer or skip| S1["1. Reality Map"]
    W -->|Wrapped up at Life Vision| H
    W -->|In progress| R["Restore active chapter and any draft"]
    S1 --> S2["2. Personal DNA"]
    S2 --> S3["3. Life Vision"]
    S3 -->|Wrap up for now| H["Read my personal portrait so far"]
    H -->|When I choose to return| S3
    S3 -->|Ready to explore choices| S4["4. Strategic Choices"]
    S4 --> S5["5. Life Experiments: zero to five actions"]
    S5 --> S6["6. Personal Compass: finish the conversation"]
    R -->|Brief interruption| C["Continue where I stopped"]
    R -->|Longer break in chat| B["Show a short reminder in the thread"]
    B --> C
    C -->|Finish remaining steps| V["Read the full six-stage review"]
    S6 --> V
    W -->|Review pending| V
    V --> D{"Does this reflect me?"}
    D -->|Clarify| E["Read the revised passage"]
    E --> D
    D -->|Confirm| F["My Compass and three artifact options"]
    W -->|Already confirmed| F
    F -->|Generate if wanted| O["My Base · My Focus · My Strategy"]
```

### How one step progresses

```mermaid
flowchart TD
    Q["Answer one open question by voice or text"] --> L["Read the coaching reflection"]
    L --> M{"Is the meaning right?"}
    M -->|Correct or expand| L
    M -->|Yes| P{"Is there more to explore?"}
    P -->|Yes| Q
    P -->|Chooses to wrap up at Life Vision| X["Show personal portrait and keep Life Vision open"]
    P -->|Ready to review| T["Read and edit the step summary"]
    T --> U["Confirm this chapter"]
    U -->|Steps 1 to 5| N["See progress and continue or pause"]
    U -->|Step 6| V["Open the full web review"]
```

**Wrapping up at Life Vision.** Someone who feels clearer about themselves may welcome the freedom of leaving the future open. When they want to stop here, bring together what they have already confirmed and leave Life Vision open. They choose when to return. The remaining steps apply when they want to continue.

### The six steps

Personal Compass guides the person through six steps in order. Each step has a purpose, a visible result and a clear point at which the person confirms it is complete.

**Progress within a step.** The person can see what they have already explored, what they are working on now and what remains before they can finish. For example, the Reality Map might show “Explored: home and relationships · Now exploring: daily routines · Still to come: review your map.” The conversation can deepen as needed. Progress reflects the ground covered, so someone who chooses to share more never sees a percentage move backwards.

| Step | What happens | What the person confirms before moving on |
|---|---|---|
| 1. Reality Map | Build on the opening answer. If the person needs a starting point, ask “Tell me about your life as it is today. Start wherever you like.” Ask one open question at a time. Follow up on what the person shares and invite them to consider angles they may have overlooked, including what brings joy, what bothers them and what feels mixed. They can skip any topic. | An editable picture of their present life. Ask “If someone only saw this map, what would they still miss?” The person adds or corrects details until the picture feels complete enough. No priority or decision is required here. |
| 2. Personal DNA | Explore real experiences for clues about strengths, needs, values and beliefs. Show which of the person’s words led to each suggested interpretation. | A personal profile containing the insights they accept, in wording they recognize as their own. |
| 3. Life Vision | Describe a good ordinary day in the future and explore two or three plausible paths toward it. | A picture of the life they want and the paths they want to consider. |
| 4. Strategic Choices | Compare those paths with their values, commitments and practical limits. | One to three priorities and what they want to protect, start, change or stop. |
| 5. Life Experiments | Ask whether the person would like to try a small action in support of their 90-day focus. | They can choose one to five actions or select **“Continue with my focus only.”** Either choice completes the step. |
| 6. Personal Compass | Finish the conversation and confirm the last step. | The first result shown is the full six-stage review in the person’s private web workspace. |

**Finishing a chapter.** Show the person what they discovered and let them edit or add something. Ask whether it feels accurate. After confirmation, briefly acknowledge completion, show progress and offer the next chapter or a break. Keep completed chapters available in My Map.

**Revisiting a chapter.** My Map distinguishes Completed, In progress and Upcoming. A small “Needs review” indicator can appear alongside a chapter’s status. Return the person to the same conversation and draft after a preview or refinement. Never restart a chapter simply because the person opened it.

**Example.** In Life Vision, someone revises “freedom” in Personal DNA to “a say in decisions that affect my work”. Compass asks, “You mentioned wanting to work remotely. How does that fit with having a say in decisions?” The person can keep remote work as a preference, revise it or come back later. A spelling correction should never trigger this question.

**Read the full review.** Begin with the personal narrative in §4.2. A contents list lets the person jump to any of the six stages. Each section gives a structured account of what they explored, preserves meaningful examples and qualifications, and highlights confirmed insights and important notes. Identify open questions and mixed feelings where they matter. The conversation and transcripts are available separately.

**Confirm the whole picture.** Ask “When you read this as a whole, do you recognize yourself in it? What feels missing, overstated or misunderstood?” The person can add a clarification, see the revised passage and confirm the review. A clarification changes the review. Revising a chapter insight requires a separate explicit edit.

**Generate shorter documents.** After confirmation, offer My Base, My Focus and My Strategy. Each draws from the confirmed review. The full review stays in the web workspace and has no product download or export option.

## 4. Release scope and boundaries

**Build 0.2 delivery.** People must be able to find, install and use MyCompass from the Apple App Store on iOS and Google Play on Android in the agreed pilot markets. A beta link or submitted build alone does not meet this goal. Keep the public landing page and private online review. Make the review accessible from either app. A full browser version of every conversation is a separate estimate. The implementation framework is an engineering choice.

The pilot requires a personal login, a private workspace, the six-step journey, the full web review and the ability to generate all three shorter documents after confirming the review. A person who completes all six steps with zero actions can still generate the documents. A person who wraps up during Life Vision can return later. That choice leaves step 3 open and does not unlock document generation.

| Included in the first pilot | What the person can do |
|---|---|
| Personal workspace | Sign in before starting. Return to the conversation, transcripts, saved progress, full review and any generated documents. |
| Voice-first answers | Use one text field with a prominent microphone icon and an accessible name. Start recording on tap. Show a waveform, elapsed time and Stop. Allow the person to edit, append another recording, type or discard before selecting Send. |
| Room to think aloud | The person can pause to think, tell a story, reconsider something they said and continue. They decide when their answer is finished. After each substantive spoken or typed answer, the person receives a coaching reflection and can confirm, correct or expand on it before the next question. The submitted wording is available to review. |
| A complete, guided journey | The person can see progress within the current step, review its result and explicitly mark it complete. The product then shows their progress across all six steps. People can refine completed chapters and preview upcoming ones. |
| Continuity across devices | The person can save progress on their phone, continue on a laptop and return to the phone at the same point. Transferring a recording while it is still in progress can wait. |
| Final review | Read the six-stage synthesis, clarify and confirm it, then choose whether to generate the shorter documents below. A facilitator may help prepare the printable copy and conduct the 30-day follow-up. |

| Required pilot output | What it contains |
|---|---|
| **Full web review** | A personal portrait followed by six sections. Connect confirmed experiences, needs, strengths, beliefs and boundaries to the desired life and priorities. Identify unresolved tensions in the person’s own terms. |
| **01. My Base** | A personal, readable, printable one-page Compass. It uses the person’s confirmed wording for their values, strengths and principles for how they treat themselves. A small **“What matters to me right now”** area draws from *My Focus*. The person reviews which wording appears on the page. |
| **02. My Focus** | The person’s priorities for the year and their focus for the next 90 days. If they choose actions, the document includes those actions and how they want to review them. With zero actions, the document is complete with the focus they confirmed. |
| **03. My Strategy** | Explain which choices support this vision, what the person gives up and why. A detailed personal vision for a future point the person chooses. It explores what enough means across money, time, relationships, physical well-being and mental well-being. Private circumstances and figures belong here when the person wants to include them. |

The pilot includes a mockup of the shareable preview for participant feedback (section 8).

**What can wait.** Starting a new round that draws on an earlier review is a future option. Long-term action tracking and automated reminders can follow once the team has seen whether people use their Compass to make decisions. Spoken answers are part of the pilot. Whether the Compass also reads its questions aloud is a separate, open design choice.

### 4.1 Intermediate portrait | Editorial requirements

**Decision 11, extended 17 December 2026.** This specification governs “What I’ve discovered about myself”, the editable portrait available after Reality Map and Personal DNA when the person chooses to wrap up at Life Vision. It also governs any reuse of these passages in later outputs. The final reveal and workspace design remain a separate decision.

#### 1. Purpose and quality standard

The portrait should still help me understand myself six months later, even if I never return to plan my future. Use the editorial question **“Would I highlight this sentence in a book about myself?”** when deciding what earns space.

| Principle | Question for the editor |
|---|---|
| Relevance | What does this tell me about myself? |
| Personal specificity | Which detail makes this recognizably my life? |
| Meaningful discovery | What can I see more clearly when these experiences are read together? |
| Authenticity | Would I say this in these words, with this degree of certainty? |
| Lasting value | Would I want to remember this once I have forgotten the conversation? |

**Level 2 is the standard throughout the portrait.** Look for a connection between an experience and what it means to the person. A connection can express a tension, a distinction, or something that consistently helps. Plain facts can support that account. A meaningful quote can stand alone.

| Depth | Fictional example | Publication rule |
|---|---|---|
| 1 · Description | I organize team meetings and most dinners with friends. | Useful evidence. When meaning is unclear, stay brief and factual. |
| 2 · Connection and self-awareness | I like bringing people together. At work and at home, I enjoy it more when someone else takes responsibility for part of the plan. | Preferred depth when the person confirms the connection. |
| 3 · Psychological interpretation | I sometimes measure my worth by how much people need me. | Include only if the person independently expressed this interpretation and confirmed it. Retain their qualifications. Repetition alone never establishes a motive. |

Compass may ask a neutral question such as “What, if anything, do those experiences have in common for you?” Keep a new interpretation outside the portrait until confirmed. Never propose a hidden motive and then treat agreement as independent authorship. If the person wants to stop, omit the unresolved idea and let them leave.

#### 2. Selecting material

Evaluate separate thoughts within each answer. A single reply can contain useful evidence and irrelevant logistics. Apply the same filter to every section, including quotations, revised chapter conclusions and saved summaries.

| Material | Example | Treatment |
|---|---|---|
| Session logistics | I have ten minutes today. | Use only to pace this session. |
| Interaction preference | I’d prefer to speak. | Use for the interface only. |
| Conversation management | I don’t understand the question. | Clarify the prompt. Exclude from the portrait. |
| Incidental circumstance | I’m sitting in a café right now. | Omit unless the person explains its relevance. |
| Meaningful life context | I’ve worked at the same company for 18 years. | Keep when it helps explain the present situation. |
| Emotional experience | Everything looks fine on paper, yet I keep feeling drained. | Preserve the tension and uncertainty about its cause. |
| Recurring behaviour | I volunteer to organize things before anyone asks. | Use concrete examples. Keep a single event specific unless the person identifies a pattern. |
| Personal value or need | I want a say in decisions that affect my work. | Describe what it means in everyday life. |
| Internal contradiction | I want more free time and keep filling my calendar. | Describe both sides without judgment when confirmed. |
| Confirmed discovery | Being good at organizing doesn’t mean I enjoy being responsible for everything. | Prioritize a discovery the person wants to remember. |
| Unconfirmed assumption | Perhaps I’m afraid of disappointing others. | Do not infer it. Apply the Level 3 rule if the person independently raises it. |
| Rejected or superseded content | That used to be true, but it no longer fits. | Exclude outdated claims from the current portrait. Preserve original history under the existing privacy rules. |

**Time can be significant.** “I have ten minutes for this chat” sets the pace. “The ten minutes I spend alone on the balcony are the only quiet part of my day” may reveal a need for solitude. Decide by meaning. Do not remove numbers indiscriminately or discard the entire opening answer.

#### 3. Five sections and their distinct roles

**My story.** Weave together where I am today, what has shaped me and what I am beginning to understand. These are editorial questions. Keep the narrative uninterrupted, with no questionnaire labels. Begin with a concrete moment or tension. End where the evidence ends, even when the question remains open. Use the latest confirmed wording, including insights the person accepted without editing.

**What matters to me.** Describe the personal meaning of values, needs and principles through choices, conditions or boundaries. For example, “I’m happy to take advice. I want to have a say in the final decision when I’m the one who will live with it.”

**What I can rely on.** Draw from natural strengths, developed capabilities, personal resources and restorative activities. Show how each helps in practice. Distinguish ability from desire. “I can turn a vague idea into a plan people can follow” does not establish a wish to manage every project.

**Patterns I notice.** Bring together specific examples and a meaning the person recognizes. Describe a pattern across contexts only when supported. A useful distinction can be small. “I’ve noticed I’m tired before anyone arrives. Sharing the preparation changes how I feel about the evening.” Avoid manufacturing a contradiction or explaining its psychological origin.

**In my own words.** Choose up to three distinctive, exact excerpts from submitted answers in the first two chapters. Favor emotional significance, specificity, realization, a clear desire or boundary, humour and recognizable phrasing. Prefer an excerpt that adds something new. Never rank by arrival order or a minimum character count. A short “I miss being curious” can be enough. Use contiguous words in context. Never stitch fragments, invent wording or silently polish a quotation. Allow replacement with another eligible excerpt or removal. Reworded text can become ordinary first-person prose after approval. Keep it outside quotation marks.

#### 4. How the portrait is built

The following flow describes editorial decisions. It does not add mandatory screens or require the person to approve every sentence again.

```mermaid
flowchart TD
    A["Submitted answers and confirmed chapter results"] --> B["Separate personal meaning from session details"]
    B --> C["Group relevant experiences and current insights"]
    C --> D["Look for connections within and across chapters"]
    D --> E{"Is the meaning supported and confirmed?"}
    E -->|Yes| F["Write in the person's voice"]
    E -->|Unclear| G{"Still exploring?"}
    G -->|Yes| H["Ask one neutral question"]
    H --> I{"Person confirms or corrects it?"}
    I -->|Yes| F
    I -->|No| J["Omit that interpretation"]
    G -->|Wrapping up| J
    J --> K["Keep only supported material"]
    F --> K
    K --> L["Check voice, evidence, quotations and repetition"]
    L --> M["Show the editable portrait"]
```

**Content schema.** The following logical fields make each passage reviewable. They can reuse existing data. The interface should hide internal labels and references from the reading experience.

| Element | Information to retain | Editorial use |
|---|---|---|
| Evidence | Source chapter, answer reference, exact excerpt where relevant, context | Separate what the person said from a summary or a sample. |
| Insight | Meaning, origin, confirmation status, evidence references, uncertainty | Distinguish the person’s interpretation from a Compass suggestion. Prefer the latest confirmed revision. |
| Connection | Linked examples or insights, meaning, depth, confirmation | Trace Level 2 claims and exclude unsupported psychological explanations. |
| Passage | Section, text, source references, prose or quote, revision and removal state | Preserve edits and prevent rejected passages from returning on reopen. |
| Quotation | Submitted answer reference and exact excerpt boundaries | Check the selected words against the source before display or replacement. |

**What happens after an edit**

```mermaid
flowchart TD
    P["Read portrait"] --> A{"What would I like to change?"}
    A -->|Wording| B["Edit one passage"]
    A -->|Quotation| C["Choose another exact excerpt"]
    A -->|Remove| D["Remove item from the portrait"]
    B --> E["Save my revision"]
    C --> E
    D --> E
    E --> F{"Does a connected insight need review?"}
    F -->|Yes| G["Offer a focused review under Decision 09"]
    F -->|No| H["Return to the same place"]
    G --> H
    H --> I["Reopen with my changes preserved"]
```

A portrait edit preserves the original conversation. Removing a passage does not delete the source answer. A user correction takes precedence over default text. Reopening or repeating wrap-up must preserve those choices. Do not regenerate the portrait without explicit permission.

#### 5. Editorial rules

1. **First person.** Use “I” and “my” in narrative and observations. Keep interface instructions outside the story. Preserve exact wording in quotations.
2. **No administrative detail.** Exclude time available for the session, onboarding and interaction instructions.
3. **No methodology language.** Keep chapter names, framework terminology and labels such as “Value”, “Assumption to test” or “Confirmed insight” out of personal prose.
4. **No generic reassurance.** Remove interchangeable encouragement or fabricated resolutions.
5. **No forced positivity.** Keep disappointment, mixed feelings and unanswered questions.
6. **No invented conclusions.** Trace every substantive statement to relevant evidence. A chapter completion flag, keyword match or sample note alone cannot establish personal meaning.
7. **No repetition.** Give each observation a primary home. A later section should add an example, implication or new perspective.
8. **No artificial symmetry.** Leave sections uneven or omit them entirely when there is little to say.
9. **No mandatory length.** A faithful two-sentence portrait is preferable to a padded page. Never supply generic paragraphs as a fallback.
10. **Preserve personal language.** Retain characteristic vocabulary, humour, intensity and qualifications such as “sometimes”, “lately” or “I’m still unsure”.

#### 6. Reading experience and visual hierarchy

Use “What I’ve discovered about myself” as the page title. Let the story lead. Use generous spacing, readable paragraphs and quiet illustrations. Keep edit actions discoverable without covering the page in buttons, badges or cards. Keep progress and navigation outside the narrative.

| Section | Reading target when supported | Presentation |
|---|---|---|
| My story | 3–6 short paragraphs | Uninterrupted editorial prose |
| What matters to me | 3–6 personally defined values | Short headings with a concrete expression of each |
| What I can rely on | 3–5 strengths or resources | Specific examples of when each helps |
| Patterns I notice | 1–3 discoveries | Give the clearest connection room to stand out |
| In my own words | Up to 3 exact excerpts | Distinct quotation styling and unobtrusive replacement or removal |

These ranges guide layout and usability testing. They are never minimums. Omit empty sections. If nothing meaningful is available, offer a voluntary writing space headed “A little space for my own thoughts” with the prompt “What would I like to remember about myself from this conversation?” Keep the prompt outside saved personal prose. Preserve **Continue to Life Vision** and **Save for later**.

#### Worked examples for design review

**Mixed opening answer, limited evidence.** The following is fictional test material. It illustrates how to handle a sparse portrait and must never be copied into an unrelated user’s result.

> I have about ten minutes and I've been reconsidering my job lately. Everything looks fine on paper, yet I keep feeling drained.

**Appropriate story if this is all the person confirms**

> Lately, I’ve been reconsidering my job. Everything looks fine on paper, yet I keep feeling drained.

Keep the job question and the feeling. Omit the time limit. Do not infer burnout, a wish to resign or the cause of the exhaustion. Avoid repeating the same sentence as a pull quote.

**Richer example with a confirmed connection.** A fictional participant describes feeling tired before dinner guests arrive, enjoying the evening when friends share cooking and routinely coordinating meetings at work. They confirm that organizing comes easily but they want to share responsibility. They recall planning dinner on Monday, dreading it by Friday, and looking forward to Saturday again after friends offered to bring food. They describe wanting friends to feel free to open the fridge, turning team ideas into plans most weeks and wanting someone else to take a turn. They submitted the exact sentence quoted below.

| Section | Example output |
|---|---|
| My story | By Friday I’m sometimes dreading a dinner I was excited to plan on Monday. Last week my friends offered to bring the food so we could cook together. I was looking forward to Saturday again. |
| What matters to me | I love evenings when everyone feels at home enough to open the fridge and get involved. |
| What I can rely on | I can turn a roomful of ideas into a plan. I do it most weeks when I bring my team together. |
| Patterns I notice | At work and with friends, I tend to take the lead because it comes easily. I’m realizing I can enjoy planning something and still want someone else to take a turn. |
| In my own words | “I want to be invited to the dinner party sometimes.” |

Use this example only with an illustrative fixture that supports every detail, including the fridge and the day of the week. Remove any detail the participant did not supply or confirm.

### 4.2 Final personal narrative | Decision 12.1

The opening of the full review helps the person explain how who they are today relates to the life they want and the choices they are making. It belongs in the web review, followed by the six chapter sections. The three standalone artifacts remain unchanged. The earlier two-chapter portrait is optional.

Apply §4.1’s rules for personal voice, evidence, corrections and uncertainty across the six chapters. Use the latest confirmed material even if the person skipped the interim portrait. Treat the following eight components as an editorial checklist. Weave related ideas together in natural prose. Avoid eight compulsory headings or a new questionnaire.

| Component | What the reader should recognise |
|---|---|
| 1. Who I am today | How I describe myself now, in language I would use |
| 2. What shaped my current reality | Experiences or circumstances I identified as significant, with no invented causes |
| 3. What matters to me and why | The needs, values and boundaries I recognise, grounded in an example where available |
| 4. What gives me strength and what gets in my way | Resources I draw on and difficulties I have noticed, including when a strength comes at a cost |
| 5. The life I want to create | A picture of ordinary life in the future I chose, including alternatives I am still considering |
| 6. Why my strategic choices make sense for me | How a priority supports that life, what it costs and why I accept that trade-off |
| 7. What I am choosing to focus on now | My current priority and how it follows from my choices, even if I selected no experiments |
| 8. What I am still figuring out | A tension or open question I actually expressed, without forcing a resolution |

**Editorial rule.** Use confirmed links between experiences, values, vision, choices and focus. Two individually confirmed facts do not establish a causal connection. If the link is unclear, keep them separate or reflect an uncertainty the person expressed. Omit unsupported material. Never fill gaps with inferred motives, psychological labels or example content. Keep removed and superseded claims out of the story and its conclusions.

**Illustrative passage, assuming every connection was confirmed**

> I enjoy leading a team. I also miss being home for dinner. When I picture a good week a few years from now, most evenings are mine. That’s why I’m looking for a role where decisions can be made during my working day, even if that narrows my options. For now, I want to understand how each team handles urgent decisions. I’m still figuring out how much travel would work for us.

**Acceptance checks for FR8**

- With rich evidence, trace each of the eight components to confirmed material. Ask the reader to explain one choice in their own words and identify the future it supports.
- With sparse evidence, zero experiments or no interim portrait, verify that the review remains readable without filler, invented actions or compulsory follow-up.
- With an unconfirmed connection, verify that the prose never states it as fact. Preserve an explicitly unresolved tension.
- After a correction, check the affected passage and dependent claims before confirmation. Keep unaffected details and the original transcript intact.

## 5. Product requirements and acceptance criteria

| Stage | Required behavior | How to verify it |
|---|---|---|
| Start · FR1, FR9 | Require personal sign-in and show the six steps. Ask “What brought you here today?” Allow a skip, keep time optional and adapt depth during the conversation. Before recording or saving personal information, explain how it will be used, who can access it and how to request their data or its deletion. | A first-time participant can tell what will happen when they tap the microphone, type immediately, and find the data controls. |
| Explore · FR2 | Ask one open question at a time. Follow up on what the person said and invite them to explore angles they may have missed. Let them pause, skip or keep talking. | A pause mid-story leaves the recording open. A person who already described their home can explore another part of life without repeating that answer. |
| Reflect and confirm · FR3, FR4 | Reflect the meaning of each substantive answer. Invite confirmation, correction or more detail before asking the next question. Keep the original account separate from the confirmed reflection. | The participant says, “You understood the situation, but what bothered me was something else.” The Compass reflects the correction and asks again. Confirming it keeps the current step open. |
| Remember and connect across steps · FR3, FR4 | Recall relevant earlier examples within the same Compass and invite the person to explore a connection. | The person can confirm, refine or reject the connection, including after switching devices. Later responses respect their answer. |
| Offer a new perspective · FR2–FR4 | When supported, point out a meaningful difference, connection or alternative explanation. Let the person refine it before moving on. | Give the same opening three different explanations. Check that the next responses differ. Reject an interpretation, reopen the journey and verify that the rejected claim is absent from later conclusions. Ask what the person sees differently, if anything. |
| Use relevant knowledge selectively · FR2–FR4 | Keep the person’s experience central. Separate the general idea from the proposed personal interpretation. | Test a helpful idea, a case where listening alone is enough and a rejected explanation. Check that the rejected explanation stays out of the portrait, summaries and three documents. |
| Build the profile · FR5 | Distinguish what someone can do, enjoys, values, needs or believes. Show the example behind each suggested insight. | “I’m good at organizing events” can appear as a skill. It becomes an interest or aspiration only if the person confirms that meaning. |
| Complete and revisit · FR1, FR4 | Confirm the summary, show progress and allow later refinement. | At chapter 4, refine a chapter 1 insight. Return to the unfinished chapter 4 answer with progress intact. |
| Wrap up for now · FR6 | Respect a request to leave the future open. | After Reality Map and Personal DNA, a participant can review their discoveries without supplying paths, priorities, actions or a return date. On return they can revisit those discoveries and resume Life Vision. |
| Choose a direction · FR6 | When the person chooses to continue through Life Vision, explore at least two plausible futures and identify practical limits before comparing them. | Someone who needs to stay in their city can set aside a relocation option and explain which remaining path fits their life. |
| Choose a focus and optional actions · FR7 | The person can finish with zero to five actions. For each action they choose, help them define when to try it, what to observe and when to review it. | Test with zero, one and five actions. With zero, the person can finish step six, confirm the full review and generate any of the three shorter documents. |
| Confirm the full review and generate shorter documents · FR8 | Present the §4.2 narrative followed by the six chapter sections. Enable generation only after explicit confirmation. | Test a clarification, reload before confirmation, and verify that the correction persists while generation remains unavailable. Confirm and generate all three from the corrected review. Check that My Base fits on one printed page. Reopen the full review in the web workspace and verify it has no download or export control. |
| Resume and recover | Show what has been saved across devices. Preserve available work if a save fails or two devices contain different edits. | Save a written draft on a phone, finish it on a laptop and return to the phone. Test a failed save and conflicting edits. The person can recover their wording without creating duplicate answers. |
| Prepare exercises · FR10 | Record the purpose, source and intended result of each exercise. Use accessible language, keep sensitive topics optional and define how the pilot handles serious distress. | A reviewer can trace each exercise to its purpose and check how the experience handles a skipped sensitive question or pauses ordinary coaching when someone needs support. |
| Connect identity, vision and strategy · FR8 | Show the reason behind each strategic choice using confirmed information. Let the person correct or reject a proposed link. | Change the reason for one priority. Verify the review and all relevant newly generated artifacts reflect the correction. If the person leaves the reason open, verify no explanation is invented. |

### Acceptance tests for Decisions 01–04, 06–11

| Decision | Starting point and user action | Expected behaviour |
|---|---|---|
| 01 · Self-understanding | During pilot feedback someone says, “I can finally explain what matters to me, but I have no plan.” | The evaluator records the insight and lack of a plan separately. The application shows only the steps actually confirmed. |
| 02 · Gentle challenge | Someone values autonomy and wants a promotion. | Compass may ask “You said you value choosing how you work. How would that fit with the new role?” It cannot tell them to decline or claim they seek approval. |
| 02 · Correction | The person explains that the promotion would increase their autonomy. | Compass reflects the correction. Once confirmed, subsequent questions and summaries respect it and omit the rejected interpretation. |
| 03 · Optional history | Someone says, “I would rather leave my family out of this.” | Continue with what matters today. Do not ask again about family origins or infer a family influence from the refusal. |
| 04 · Uncertain but engaged | In Life Vision the person says, “I don’t know yet, but let’s explore.” | Stay in Life Vision. Ask one open question. Do not close the session or mark the step complete. |
| 04 · Intentional wrap-up | After confirming steps 1 and 2, the person asks to stop exploring the future for now. | Summarize confirmed material, preserve progress at 2 of 6 and keep step 3 open. Do not generate a plan, request a deadline or classify this as abandonment. |
| 04 · Return | After a successful save, the person signs in on another device. | Their confirmed material remains available. They can resume Life Vision without repeating steps 1 and 2. The full review and shorter documents retain their existing prerequisites. |
| 06 · Interim portrait | Choose to wrap up with one confirmed insight and one rejected interpretation. | Show the confirmed insight in context, omit the rejected interpretation and preserve 2 of 6. Reopen after saving and resume at Life Vision without unlocking the final outputs. |
| 06 · Naming | Check chapter lists, review headings, artifact cards and printable views. | All user-facing names match Decision 06. |
| 07 · First visit | Say “I have five minutes and I’m reconsidering my job.” | Acknowledge the time limit. Ask one relevant question about life today without repeating the purpose or asking the person to select a depth. |
| 07 · Skip and resume | Skip the opening question, answer a Reality Map prompt, save and return. | No time or depth input blocks progress. Restore the conversation without restarting onboarding. |
| 08 · Mixed input | Type a phrase, record twice, edit the draft and send. | Both segments append without overwriting edits. Stop triggers no reflection. Send creates one message and one reflection using only the final text. |
| 08 · Discard | Stop recording and discard the draft. | No message, insight, reflection or progress change. |
| 08 · Fallback | Deny microphone access or simulate transcription failure with existing text. | Preserve text, explain the issue and keep typing available. Verify audio disposal separately. |
| 09 · Preview | Open chapter 5 while in chapter 2. | Show its purpose and prerequisite. Returning restores the draft. No answers, progress or access rights change. |
| 09 · Refine | Correct one earlier insight and optionally revisit its exercise. | Keep the original account and progress. Update only the confirmed insight. No full chapter reconfirmation. |
| 09 · Connected choice | Change a value linked to a priority. Try keeping, revising and deferring the priority separately. | Explain the link. Retain the prior choice until the person approves a change. Leave unrelated content alone. |
| 09 · Wording only | Correct punctuation. | No follow-up or review indicator. |
| 10 · Active return | Reopen the same conversation after a brief interruption and a longer break. | Both land on the same question. Only the longer break adds context. No welcome gate or duplicate message. |
| 10 · Draft | Return after a longer break with an unsent voice transcript. | The original draft remains editable and visible. It has not informed the reminder, insights or progress. |
| 10 · Portrait | Compare a pause with an intentional wrap-up. Resume Life Vision from the portrait, then leave again. | Only wrap-up opens the portrait. After resuming, the next visit opens the active conversation. |
| 10 · Final review | Return once before confirmation and once after. | First restore the unfinished review. After confirmation show the full document and three artifact options. |
| 11 · Voice | Read a portrait with a confirmed pattern, a tentative preference and an unconfirmed interpretation. | The story uses first person throughout, keeps uncertainty intact and excludes the unconfirmed interpretation. |
| 11 · Ownership | Reword one observation, remove another and reopen the portrait. | Both changes persist. Original answers remain available. Direct quotations match submitted words exactly. |
| 11 · Mixed input | Mention ten minutes available and doubts about work in one message. | Neither the story nor quotations include session timing. Work concerns remain. Meaningful quiet time in a separate example survives. |
| 11 · Depth | Supply two related examples, then confirm a connection about shared responsibility. | The portrait expresses the connection once. It makes no claim about self-worth. |
| 11 · Interpretation | Compare a repeated behaviour with a person’s independently expressed and confirmed explanation. | Only the latter can support Level 3 wording. Agreement with a leading suggestion is insufficient. |
| 11 · Sparse evidence | Provide one statement, then repeat with no eligible material. | The first result stays short. The second offers an optional writing space. Neither includes generic or demo prose. |
| 11 · Quote selection | Supply lengthy setup messages followed by a short, distinctive sentence. Replace the chosen excerpt. | Relevance wins over order and length. Every quotation matches submitted wording. Rewritten prose loses quotation marks. |
| 11 · Readability | Read a populated portrait on a phone and point to a sentence worth keeping. | The reader can find a discovery and correct one item without navigating an approval sequence. Record confusion or lack of recognition. |

**Boundaries of reflection.** Connect the person’s examples and gently question apparent tensions. Leave the conclusion to them. When someone mentions a family or professional expectation, ask whether it still fits the life they want. Understanding its origins is optional. Verify that a participant who declines to explore the past can continue, and that Compass accepts a consciously chosen trade-off without recommending a different path.

**Coaching reflection.** After a person speaks or types an answer, the Compass reflects back what it heard. It draws on the person’s own words and examples to express what seems important to them. It leaves room for mixed feelings, uncertainty and several things mattering at once. When the Compass thinks it hears an underlying concern or priority, it offers that understanding tentatively and asks the person to confirm or correct it.

For example, someone says, “I love having friends over. But by Friday I’m already tired thinking about Saturday. Last weekend someone else organized everything, and I actually looked forward to going.”

The Compass might reflect: “You enjoy seeing your friends. What I hear is that by Friday, you’re already tired of being the one who has to make it happen. When someone else organized the evening, you could look forward to it again. Did I hear that right, or is there something else about those weekends that matters more to you?”

The person can confirm, correct the reflection by voice or text, or add something they had forgotten. If they correct it, the Compass reflects the revised understanding before continuing. Confirming a reflection means “you understood this answer.” The person confirms the whole step separately when they feel the picture is complete.

**Remember and connect across steps.** The Compass carries the conversation forward. When a new story sheds light on something the person shared earlier, it recalls the specific example, explains the connection it hears and invites the person to explore it. A later story may reinforce an earlier insight, add nuance or reveal that the person sees things differently now. The person decides what the connection means and whether to keep it.

For example, someone describes a colleague who asked for their opinion before making a decision. Later they say they want a team that thinks things through together. The Compass might ask, “You liked that she came to you while the decision was still open. Is the important part for you being treated as a partner, or would you put it differently?” The person’s clarification can become a new insight in the current step, linked to both stories. The earlier insight changes only if the person explicitly revises it.

## 6. Data, privacy and technical constraints

**Accounts and access.** Personal login is required before starting. The workspace holds the account owner’s conversation, transcripts, progress, full review and generated documents across devices. Test access using two separate pilot accounts and again after sign-out. The full review is web-only. Account-level data requests and deletion are handled through the stated privacy process.

**Speaking and reading.** Explain before recording that Stop sends audio for transcription. Delete audio immediately after transcription. Append the resulting text to the draft and preserve existing edits. Only Send adds the final text to the conversation and triggers a reflection. Discarded wording stays out of conversation history, insights and summaries. The person can confirm or correct the reflection separately.

| Information | How the pilot handles it |
|---|---|
| Voice recording | Use audio only to produce the transcript. Immediate deletion applies to the app and its transcription provider. Before enabling recording, verify that neither retains audio in logs, backups or a playback history. If transcription fails, tell the person and offer to record again or type. |
| Transcripts and typed answers | Save submitted answers in conversation order and make them available across the person’s devices. During an open step, the person can correct a transcription error. If that changes the meaning, the Compass offers a revised reflection for confirmation. Preserve the original conversation. People can refine an insight at any time and add a clarification at final review. |
| Reflections, insights and strategy | Keep the person’s words distinguishable from the Compass’s interpretation. Link confirmed insights to the examples behind them so the Compass can recall relevant stories in later steps of the same journey. |
| Access, retention and deletion | Before collecting answers, explain who can access them, which services process them, how long the saved text is kept, and how the person can export or delete it. Personal stories can identify the speaker or someone they mention. Keep them out of routine logs. Before the pilot, verify sign-in, device access, protection during transfer and storage, and what deletion does to linked insights and backups. |

**Pilot check.** Speak on the phone and send the answer. The next thing in focus should be the Compass reflecting back what it heard. Open the same Compass on a laptop and scroll up: the complete transcript should be there. Separately verify that the recording was deleted immediately after transcription.

## 7. Success measures and validation plan
**Proposed test for Decision 05.** After the full review, ask “Pick one choice you’re considering. How, if at all, does it fit the life you want and what you know about yourself?” Record whether the person explains a connection in their own words, spots a conflict, sees no link or remains unsure. Ask what the review helped them notice. Report counts alongside the self-understanding question below, including missing answers. Keep intentional early wrap-ups separate.

Record intentional wrap-ups separately from dropouts. Ask what the person took away while leaving the future open. For those who finish all six steps, evaluate the full review first, then My Base if the person generates it. Include participants who chose zero actions. Record which output each participant actually reviewed.

**Pilot interview.** Ask “What, if anything, do you understand about yourself now that you didn’t when you started?” Record whether the person felt understood, relieved or more confident in their own judgement, including mixed or negative experiences. Assess this separately from readiness to plan.

**Review quality.** The person recognizes themselves in the full review, can find the details they want to revisit and feels it was worth the time spent. For My Base, assess whether the shorter page brings their priorities back to mind at a glance.

| When | What we ask | What we learn |
|---|---|---|
| After step six | Ask “Does this full review capture what mattered in our conversation, including the details you would want to come back to?” Invite corrections and ask whether the review was worth the time. | Accuracy, depth and value for time. Record actual session time alongside their answer. |
| After generating My Base | Ask “Does this page bring the most important parts back to mind at a glance?” | Whether the shorter format preserves the person’s meaning. |
| At the 30-day follow-up | Ask: “Which did you return to: the full web review, a shorter document, or neither? Since we last spoke, when, if ever, did it come to mind? What did it do for you in that moment?” | Whether it has value in ordinary life. Someone might see it on their wall and remember a priority, reopen it on their phone for reassurance, use it for a decision, or find they had little reason to revisit it. |

**How we interpret the feedback.** Report how many participants felt accurately represented and considered the experience worth their time, alongside their reasons and the number who responded. Treat confidence, reminders, decisions and completed actions as different ways the Compass may help. Printing the page, revisiting it daily or completing an action is optional. If people recognize themselves in the conversation but describe the final page as generic, revise how the page is written. If they value the page but say the journey took too long, revise the questions and follow-ups.

**Pilot plan.** Start with the proposed 5 to 10 participants. Seek feedback from people who leave early as well as those who finish. Use their examples to decide what to keep, shorten or redesign before a wider release.

## 8. Risks, dependencies and open decisions

**Portrait usability · Decisions 06 and 11.** Use the existing workspace to show “What I’ve discovered about myself” with options to review wording and resume Life Vision. Test whether participants can find the portrait and resume without confusing it with the final review.

The main pilot risk is that someone spends time and energy telling personal stories, then receives a review that feels too generic to have been worth the conversation. Assess the time spent and the value of the finished page together. A long conversation may feel worthwhile if the person wants to keep the result. Even a short one can feel wasted if the page could belong to anyone.

| Risk or decision | What the team will do | Owner and timing |
|---|---|---|
| The conversation asks too much for what the person gets back. | Record time by step. At the end, put the printed page in front of the participant and ask, “Which part feels most like you? Where did we spend time on something that didn’t earn its place here?” Ask people who leave early where the conversation stopped feeling useful. Use the answers to decide which questions to shorten, remove or explore more deeply. | Product owner, after each pilot session and before wider release. |
| The page looks polished but loses the person’s voice. | Review the page at actual print size. Ask the person to point to a phrase they would keep on their wall and one they would rewrite. Check whether their main priorities are easy to find and whether the wording captures what those priorities mean to them. | Product owner with pilot participants, during prototype and pilot reviews. |
| Someone wants to show what they made while keeping their story private. | Test a compact shareable-preview mockup in the pilot. Show section headings and placeholder shapes. Illustrate how the person could choose a phrase to include and see exactly what others would see. Use placeholders for omitted details, even if they look blurred. A working sharing feature is a later decision informed by pilot feedback. | Product owner with pilot participants, during prototype testing. Technical review before any future sharing feature. |
| Voice processing and cross-device access depend on the technology chosen. | Verify immediate audio deletion after transcription, transcript access and correction, and resuming the same Compass on another device. Confirm provider access, text retention and deletion arrangements before collecting personal stories. | Product owner with technical and privacy reviewers, before the first participant records an answer. |
| Release readiness and resources are still open. | Review exercise sources, reuse rights and safety behavior. Use pilot feedback, available budget and team capacity to decide whether to revise, release or stop. | Product owner with relevant reviewers, before committing to a public release. |

