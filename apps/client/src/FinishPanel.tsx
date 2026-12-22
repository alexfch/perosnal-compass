import type { Message } from "./api";

/** The chapter's result, shown before the person marks it finished. */
export function FinishPanel({ name, messages, onFinish, onBack }: { name: string; messages: Message[]; onFinish: () => void; onBack: () => void }) {
  const all = messages.flatMap((m) => m.reflection?.discoveries ?? []);
  const kept = all.filter((d) => d.status === "confirmed" || d.status === "revised");
  const open = all.filter((d) => d.status === "proposed");
  return (
    <section className="card" aria-label="Chapter summary">
      <h3>What you kept from {name}</h3>
      {kept.length ? <ul>{kept.map((d) => <li key={d.id}>{d.wording}</li>)}</ul> : <p className="muted">Nothing is kept yet. That is allowed.</p>}
      {open.length > 0 && <p className="muted">{open.length} suggestion(s) are unanswered and will not be used unless you keep them.</p>}
      <div className="row">
        <button className="primary" onClick={onFinish}>Yes, this chapter is finished</button>
        <button onClick={onBack}>Not yet</button>
      </div>
    </section>
  );
}
