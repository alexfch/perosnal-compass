import type { ArtifactId, ChapterId } from "@compass/shared";

export type ReviewSections = Record<ChapterId, { text: string; edited: boolean; fingerprint: string }>;
export type GeneratedDocuments = Record<ArtifactId, string>;

/** Writes the three documents from one confirmed review snapshot. The model adapter will implement this later. */
export interface DocumentGenerator {
  generate(sections: ReviewSections): Promise<GeneratedDocuments>;
}

const NONE = "Nothing was recorded for this part, and nothing has been added.";
const part = (title: string, text: string | undefined) => `${title}\n${text?.trim() || NONE}`;

/** Deterministic stand-in. It only rearranges the person's confirmed wording and never adds content. */
export class FixtureDocumentGenerator implements DocumentGenerator {
  async generate(s: ReviewSections): Promise<GeneratedDocuments> {
    return {
      "my-base": ["My Base", part("What I value", s["personal-dna"]?.text), part("My principles and open questions", s["personal-compass"]?.text)].join("\n\n"),
      "my-focus": ["My Focus", part("What I plan to try in the next 90 days", s["life-experiments"]?.text)].join("\n\n"),
      "my-strategy": ["My Strategy", part("The life I want", s["life-vision"]?.text), part("What I am choosing between", s["strategic-choices"]?.text)].join("\n\n"),
    };
  }
}
