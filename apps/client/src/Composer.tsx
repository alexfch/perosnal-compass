import { useRef, useState } from "react";
import { sendAnswer } from "./api";
import { canRecord, Recorder } from "./Recorder";
import { useDraft } from "./useDraft";

export function Composer({ chapter, initial, onSent, onError, voice = false }: { voice?: boolean; chapter: string; initial: { text: string; version: number }; onSent: () => void; onError: (m: string) => void }) {
  const draft = useDraft(chapter, initial);
  const [sending, setSending] = useState(false);
  // Transcription finishes later, so it appends to whatever the box holds by then.
  const latest = useRef(draft.text);
  latest.current = draft.text;
  // One request id per attempt, reused on retry so a double tap or a flaky connection sends one answer.
  const attempt = useRef<{ id: string; text: string } | null>(null);

  async function send() {
    const text = draft.text.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const version = await draft.flush();
      if (version === null) return onError("Your draft could not be saved yet, so it was not sent.");
      if (attempt.current?.text !== text) attempt.current = { id: crypto.randomUUID(), text };
      await sendAnswer(chapter, version, text, attempt.current.id);
      attempt.current = null;
      onSent();
    } catch {
      onError("That did not send. Your words are still here. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="composer" aria-label="Your answer">
      {draft.conflict && (
        <div role="alert" className="notice">
          <p>This draft was changed on another device.</p>
          <p className="muted">Saved version: “{draft.conflict.serverText || "(empty)"}”</p>
          <div className="row">
            <button onClick={() => draft.resolve("server")}>Use the saved version</button>
            <button onClick={() => draft.resolve("mine")}>Keep what I typed</button>
          </div>
        </div>
      )}
      <textarea aria-label="Your answer" rows={5} value={draft.text} onChange={(e) => draft.setText(e.target.value)} placeholder="Type here. Nothing is sent until you press Send." />
      {voice && canRecord() && <Recorder onText={(t) => draft.setText(latest.current.trim() ? `${latest.current.trimEnd()} ${t}` : t)} onError={onError} />}
      <div className="row between">
        <span className="muted" aria-live="polite">{{ saved: "Saved", saving: "Saving…", dirty: "Not saved yet", offline: "Offline, will retry", conflict: "Needs your choice" }[draft.status]}</span>
        <button className="primary" disabled={sending || !draft.text.trim() || draft.status === "conflict"} onClick={send}>{sending ? "Sending…" : "Send"}</button>
      </div>
    </section>
  );
}
