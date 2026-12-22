import { useState } from "react";
import { askAgain, reviewDiscovery, skipQuestion, type Discovery, type Message } from "./api";

function DiscoveryCard({ d, onChanged, onError }: { d: Discovery; onChanged: () => void; onError: (m: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [wording, setWording] = useState(d.wording);
  const act = async (action: "confirm" | "edit" | "reject") => {
    try {
      await reviewDiscovery(d.id, d.revision, action, action === "edit" ? wording : undefined);
      setEditing(false);
    } catch {
      onError("That changed somewhere else. Showing the latest.");
    }
    onChanged();
  };
  if (d.status === "rejected" && !editing) {
    return (
      <p className="muted">
        Set aside: you said this wasn't right. <button className="link" onClick={() => setEditing(true)}>Change</button>
      </p>
    );
  }
  return (
    <div className={`discovery ${d.status}`}>
      {editing ? (
        <>
          <textarea aria-label="Correct this" value={wording} onChange={(e) => setWording(e.target.value)} rows={3} />
          <div className="row">
            <button className="primary" disabled={!wording.trim()} onClick={() => act("edit")}>Save my wording</button>
            <button onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </>
      ) : (
        <>
          <p>{d.wording}</p>
          {d.status === "proposed" ? (
            <div className="row" role="group" aria-label="Is this right?">
              <button onClick={() => act("confirm")}>Yes, keep it</button>
              <button onClick={() => setEditing(true)}>Almost, but…</button>
              <button onClick={() => act("reject")}>Not me</button>
            </div>
          ) : (
            <div className="row">
              <span className="muted">{d.status === "confirmed" ? "Kept" : "In your words"}</span>
              <button className="link" onClick={() => setEditing(true)}>Change</button>
              <button className="link" onClick={() => act("reject")}>Not me any more</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MissingReply({ id, onChanged, onError }: { id: string; onChanged: () => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    try { await askAgain(id); } catch { onError("Compass could not reply just now. Your answer is saved."); }
    setBusy(false);
    onChanged();
  };
  return (
    <p className="muted">
      {busy ? "Compass is thinking…" : "No reply yet. Your answer is saved."} {!busy && <button className="link" onClick={retry}>Ask for a reply</button>}
    </p>
  );
}

export function Thread({ messages, onChanged, onError }: { messages: Message[]; onChanged: () => void; onError: (m: string) => void }) {
  if (!messages.length) return null;
  return (
    <ol className="thread" aria-label="Conversation">
      {messages.map((m, i) => (
        <li key={m.id}>
          <p className="you">{m.body}</p>
          {m.reflection ? (
            <>
              <p className="compass">{m.reflection.reply}</p>
              {m.reflection.discoveries.map((d) => <DiscoveryCard key={`${d.id}:${d.revision}`} d={d} onChanged={onChanged} onError={onError} />)}
              {i === messages.length - 1 && m.reflection.reply.includes("?") && (m.reflection.skipped
                ? <p className="muted">Skipped. Carry on with anything you like.</p>
                : <button className="link" onClick={() => skipQuestion(m.id).then(onChanged).catch(() => onError("Could not skip. Try again."))}>Skip this question</button>)}
            </>
          ) : (
            <MissingReply id={m.id} onChanged={onChanged} onError={onError} />
          )}
        </li>
      ))}
    </ol>
  );
}
