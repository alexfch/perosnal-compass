// Shared vocabulary for client and server. Names follow 01_PRD.md and BUILD.md.

export const CHAPTERS = [
  { ordinal: 1, id: "reality-map", name: "Reality Map" },
  { ordinal: 2, id: "personal-dna", name: "Personal DNA" },
  { ordinal: 3, id: "life-vision", name: "Life Vision" },
  { ordinal: 4, id: "strategic-choices", name: "Strategic Choices" },
  { ordinal: 5, id: "life-experiments", name: "Life Experiments" },
  { ordinal: 6, id: "personal-compass", name: "Personal Compass" },
] as const;

/** Plain-language purpose of each chapter, shown when previewing or revisiting it (BUILD.md §2). */
export const CHAPTER_ABOUT: Record<(typeof CHAPTERS)[number]["id"], string> = {
  "reality-map": "Your life today: what gives you energy, what drains it, and what you have to work around.",
  "personal-dna": "What you value, need, believe and are good at, and where your boundaries are.",
  "life-vision": "The life you would like, at a time ahead that you choose.",
  "strategic-choices": "Comparing possible paths, their limits and what you would set aside.",
  "life-experiments": "What matters this year, what to focus on for 90 days, and optional small actions.",
  "personal-compass": "Your principles, corrections, open questions and the connections you agree with.",
};

export type ChapterId = (typeof CHAPTERS)[number]["id"];

export const ARTIFACTS = [
  { ordinal: 1, id: "my-base", name: "My Base" },
  { ordinal: 2, id: "my-focus", name: "My Focus" },
  { ordinal: 3, id: "my-strategy", name: "My Strategy" },
] as const;

export type ArtifactId = (typeof ARTIFACTS)[number]["id"];

export type ChapterStatus = "upcoming" | "in_progress" | "completed";

/** Pause, early wrap-up and completion are separate outcomes (BUILD.md §2). */
export type JourneyStatus =
  | "in_progress"
  | "wrapped_for_now"
  | "review_pending"
  | "review_confirmed";

export type DiscoveryStatus = "proposed" | "confirmed" | "revised" | "rejected";

export type DiscoveryType = "strength" | "interest" | "value" | "need" | "belief" | "boundary";

export interface HealthResponse {
  ok: true;
  service: "mycompass-server";
  version: string;
}
