import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewView } from "./ReviewView";
import type { DocumentsState, Review } from "./api";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const section = (chapter: string, name: string, text: string) => ({ chapter, name, text, edited: false });
const baseReview: Review = {
  id: "11111111-1111-4111-8111-111111111111",
  revision: 1,
  status: "draft",
  version: 1,
  sourceChanged: false,
  narrative: "She likes being a beginner.",
  sections: [section("reality-map", "Reality Map", "Work sometimes needs Ruth."), section("life-experiments", "Life Experiments", "")],
};
const noDocs: DocumentsState = { latestJob: null, outOfDate: false, documents: [] };

const calls: string[] = [];
function serve(review: Review, docs: DocumentsState) {
  calls.length = 0;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url.replace("/api", "")}`;
    calls.push(key);
    const body = key.includes("/documents") && !key.includes("generate") && !key.includes("retry") ? docs : key.includes("generate") ? { id: "j", status: "succeeded" } : review;
    return new Response(JSON.stringify(body), { status: 200 });
  }));
}
let root: HTMLElement;
const render = async () => {
  root = document.createElement("div");
  document.body.append(root);
  await act(async () => createRoot(root).render(<ReviewView onError={() => {}} />));
  await act(async () => {});
};
const button = (text: string) => [...root.querySelectorAll("button")].find((b) => b.textContent?.includes(text));

beforeEach(() => localStorage.clear());
afterEach(() => { vi.unstubAllGlobals(); root.remove(); });

describe("ReviewView", () => {
  it("shows the story, editable passages and a confirm button for a draft", async () => {
    serve(baseReview, noDocs);
    await render();
    expect(root.textContent).toContain("She likes being a beginner.");
    expect(root.querySelector("textarea[aria-label='Reality Map passage']")).toBeTruthy();
    expect(button("Confirm my review")).toBeTruthy();
    expect(button("Create my three documents")).toBeUndefined(); // not before confirming
  });

  it("offers an update, and no confirm, when something kept has changed", async () => {
    serve({ ...baseReview, sourceChanged: true }, noDocs);
    await render();
    expect(root.textContent).toContain("Something you kept has changed");
    expect(button("Update my review")).toBeTruthy();
    expect(button("Confirm my review")).toBeUndefined();
  });

  it("is read-only once confirmed and offers the documents", async () => {
    serve({ ...baseReview, status: "confirmed", version: 3 }, noDocs);
    await render();
    expect(root.querySelector("textarea")).toBeNull();
    expect(button("Create my three documents")).toBeTruthy();
    await act(async () => button("Create my three documents")!.click());
    expect(calls).toContain("POST /documents/generate");
  });

  it("keeps the review and offers a retry when generation failed", async () => {
    serve({ ...baseReview, status: "confirmed" }, { latestJob: { id: "22222222-2222-4222-8222-222222222222", status: "failed", attempts: 1 }, outOfDate: false, documents: [] });
    await render();
    expect(root.textContent).toContain("Your review and edits are safe");
    expect(button("Try again")).toBeTruthy();
    expect(button("Create my three documents")).toBeUndefined();
  });

  it("shows the three documents with print buttons, and warns when they are out of date", async () => {
    const docs: DocumentsState = {
      latestJob: { id: "j", status: "succeeded", attempts: 1 },
      outOfDate: true,
      documents: [
        { id: "a", type: "my-base", content: "My Base\n\nWhat I value\nInfluence." },
        { id: "b", type: "my-focus", content: "My Focus\n\nWhat I plan to try\nNothing was recorded for this part, and nothing has been added." },
        { id: "c", type: "my-strategy", content: "My Strategy\n\nThe life I want\nTime to make things." },
      ],
    };
    serve({ ...baseReview, status: "out_of_date" }, docs);
    await render();
    expect(root.querySelectorAll("article.doc")).toHaveLength(3);
    expect(root.querySelector("article[data-doc='my-base'] h4")?.textContent).toBe("What I value");
    expect(button("Print My Focus")).toBeTruthy();
    expect(root.textContent).toContain("Files you already saved will not change");
    expect(button("Create my three documents")).toBeUndefined();
  });
});
