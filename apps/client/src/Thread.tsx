import { useState } from "react";
import { reviewDiscovery, type Discovery, type Message } from "./api";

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
  if (d.status === "rejected") return <p className="muted">Set aside: you said this wasn't right.</p>;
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
            <p className="muted">{d.status === "confirmed" ? "Kept" : "In your words"}</p>
          )}
        </>
      )}
    </div>
  );
}

export function Thread({ messages, onChanged, onError }: { messages: Message[]; onChanged: () => void; onError: (m: string) => void }) {
  if (!messages.length) return <p className="muted">Nothing here yet. Start wherever you like.</p>;
  return (
    <ol className="thread" aria-label="Conversation">
      {messages.map((m) => (
        <li key={m.id}>
          <p className="you">{m.body}</p>
          {m.reflection ? (
            <>
              <p className="compass">{m.reflection.reply}</p>
              {m.reflection.discoveries.map((d) => <DiscoveryCard key={d.id} d={d} onChanged={onChanged} onError={onError} />)}
            </>
          ) : (
            <p className="muted">Compass is still thinking about this one.</p>
          )}
        </li>
      ))}
    </ol>
  );
}
