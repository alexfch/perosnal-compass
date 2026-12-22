import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FinishPanel } from "./FinishPanel";
import { Recorder } from "./Recorder";
import { Thread } from "./Thread";
import type { Message } from "./api";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: HTMLElement;
const render = async (ui: React.ReactElement) => {
  root = document.createElement("div");
  document.body.append(root);
  await act(async () => createRoot(root).render(ui));
};
const button = (t: string) => [...root.querySelectorAll("button")].find((b) => b.textContent?.includes(t));
afterEach(() => { vi.unstubAllGlobals(); root.remove(); });

const message = (reflection: Message["reflection"]): Message => ({ id: "m1", chapter: "reality-map", body: "Hello.", created_at: "", reflection });

describe("conversation", () => {
  it("offers to ask again when there is no reply", async () => {
    await render(<Thread messages={[message(null)]} onChanged={() => {}} onError={() => {}} />);
    expect(button("Ask for a reply")).toBeTruthy();
  });

  it("offers to skip a question, and says when it was skipped", async () => {
    await render(<Thread messages={[message({ reply: "Why?", discoveries: [] })]} onChanged={() => {}} onError={() => {}} />);
    expect(button("Skip this question")).toBeTruthy();
    root.remove();
    await render(<Thread messages={[message({ reply: "Why?", skipped: true, discoveries: [] })]} onChanged={() => {}} onError={() => {}} />);
    expect(button("Skip this question")).toBeUndefined();
    expect(root.textContent).toContain("Skipped");
  });

  it("summarises only kept wording before a chapter is finished", async () => {
    const d = (id: string, wording: string, status: "confirmed" | "proposed" | "rejected") => ({ id, wording, status, type: "value", revision: 1 });
    await render(<FinishPanel name="Reality Map" messages={[message({ reply: "ok", discoveries: [d("1", "Kept one", "confirmed"), d("2", "Open one", "proposed"), d("3", "Refused one", "rejected")] })]} onFinish={() => {}} onBack={() => {}} />);
    expect(root.querySelectorAll("li")).toHaveLength(1);
    expect(root.textContent).toContain("1 suggestion(s) are unanswered");
    expect(root.textContent).not.toContain("Refused one");
  });
});

describe("recording", () => {
  it("says typing still works when the microphone is refused", async () => {
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => Promise.reject(new Error("denied")) } });
    const errors: string[] = [];
    await render(<Recorder onText={() => {}} onError={(m) => errors.push(m)} />);
    await act(async () => button("Record")!.click());
    expect(errors[0]).toContain("type instead");
  });
});
