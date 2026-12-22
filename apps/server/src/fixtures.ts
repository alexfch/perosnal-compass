import type { Db } from "./db.js";

// Fictional people only. example.test cannot receive real mail.
export const FIXTURE_ACCOUNTS = {
  ruth: "ruth@example.test",
  sam: "sam@example.test",
  /** Has finished all six chapters, ready for the review. */
  ruthDone: "ruth.done@example.test",
  reviewer: "reviewer@example.test",
} as const;

export async function inviteAccount(db: Db, email: string, role: "participant" | "reviewer" = "participant"): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO accounts (email, role) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role RETURNING id`,
    [email.trim().toLowerCase(), role],
  );
  return rows[0]!.id;
}

/** Two independent test accounts, a reviewer account and a short seeded Ruth journey. Safe to run twice. */
export async function seedFixtures(db: Db): Promise<void> {
  const ruth = await inviteAccount(db, FIXTURE_ACCOUNTS.ruth);
  await inviteAccount(db, FIXTURE_ACCOUNTS.sam);
  await inviteAccount(db, FIXTURE_ACCOUNTS.reviewer, "reviewer");
  await seedCompletedJourney(db, FIXTURE_ACCOUNTS.ruthDone, { experiments: true });

  await db.query(`INSERT INTO journeys (account_id) VALUES ($1) ON CONFLICT (account_id) DO NOTHING`, [ruth]);
  const { rows } = await db.query<{ id: string }>(`SELECT id FROM journeys WHERE account_id = $1`, [ruth]);
  const journeyId = rows[0]!.id;
  const answers = [
    "Jo and I were picking twelve photos for a calendar for the kitchen. We got stuck on September. I could tell you everything we'd got done at work in September. I couldn't remember what I'd done for the fun of it.",
    "April. We're on the kitchen floor eating chips. I miss having people in my kitchen on a day when I haven't cleaned it.",
  ];
  for (const [i, body] of answers.entries()) {
    await db.query(
      `INSERT INTO messages (journey_id, chapter, request_id, body) VALUES ($1, 'reality-map', $2, $3)
       ON CONFLICT (journey_id, request_id) DO NOTHING`,
      [journeyId, `seed-ruth-${i + 1}`, body],
    );
  }
}

const RUTH_KEPT: Record<string, string> = {
  "reality-map": "Work sometimes genuinely needs Ruth. Routine requests also displace plans without a conscious choice. She wants to consider the promotion and keep the parts of life she enjoys now.",
  "personal-dna": "She likes being a beginner and having friends around without planning a whole occasion. Ruth values influence, shared problem-solving and reliability.",
  "life-vision": "More influence at work, time to make things, financial security, sleep, friendship and some unscheduled time.",
  "strategic-choices": "Applying is conditional. It is still unclear which demands come with the job and which Ruth would impose on herself.",
  "life-experiments": "Ruth will try offering another meeting time, return to the print room and pause the Friday report.",
  "personal-compass": "Ruth wants everyday closeness, the freedom to learn and the chance to influence work she cares about. She wants a bigger role if she can shape how the work gets done.",
};

/**
 * A journey with all six chapters confirmed and one kept discovery per chapter, so the review can be built (BUILD.md work D).
 * With experiments: false the Life Experiments chapter has nothing kept, to test the zero-experiment case.
 */
export async function seedCompletedJourney(db: Db, email: string, opts: { experiments: boolean }): Promise<void> {
  const account = await inviteAccount(db, email);
  const j = await db.query<{ id: string }>(
    `INSERT INTO journeys (account_id, status, active_chapter) VALUES ($1, 'review_pending', 'personal-compass')
     ON CONFLICT (account_id) DO UPDATE SET account_id = EXCLUDED.account_id RETURNING id`,
    [account],
  );
  const journeyId = j.rows[0]!.id;
  for (const [chapter, wording] of Object.entries(RUTH_KEPT)) {
    await db.query(`INSERT INTO chapter_confirmations (journey_id, chapter) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [journeyId, chapter]);
    if (chapter === "life-experiments" && !opts.experiments) continue;
    const m = await db.query<{ id: string }>(
      `INSERT INTO messages (journey_id, chapter, request_id, body) VALUES ($1, $2, $3, $4) ON CONFLICT (journey_id, request_id) DO NOTHING RETURNING id`,
      [journeyId, chapter, `seed-done-${chapter}`, `Fictional answer for ${chapter}.`],
    );
    if (m.rows[0]) {
      await db.query(`INSERT INTO discoveries (journey_id, source_message_id, wording, type, status, revision) VALUES ($1, $2, $3, 'value', 'confirmed', 2)`, [journeyId, m.rows[0].id, wording]);
    }
  }
}
