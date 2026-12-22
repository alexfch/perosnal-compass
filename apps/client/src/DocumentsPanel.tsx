import { useCallback, useEffect, useState } from "react";
import { generateDocuments, loadDocuments, retryJob, type DocumentsState, type GeneratedDoc, type Review } from "./api";

const NAMES: Record<string, string> = { "my-base": "My Base", "my-focus": "My Focus", "my-strategy": "My Strategy" };

/** Content arrives as a title line, then blocks of "Heading\nbody". Show it as a page. */
function DocumentPage({ doc }: { doc: GeneratedDoc }) {
  const [title, ...blocks] = doc.content.split(/\n\n+/);
  return (
    <article className="doc" data-doc={doc.type} aria-label={NAMES[doc.type]}>
      <h3>{title}</h3>
      {blocks.map((b, i) => {
        const [heading, ...body] = b.split("\n");
        return (
          <section key={i}>
            <h4>{heading}</h4>
            <p>{body.join("\n")}</p>
          </section>
        );
      })}
    </article>
  );
}

function print(type?: string) {
  // The print style shows only the chosen document, or all of them when no type is set.
  if (type) document.body.dataset.print = type;
  const clear = () => { delete document.body.dataset.print; window.removeEventListener("afterprint", clear); };
  window.addEventListener("afterprint", clear);
  window.print();
}

export function DocumentsPanel({ review, onError }: { review: Review; onError: (m: string) => void }) {
  const [state, setState] = useState<DocumentsState | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => loadDocuments().then(setState).catch(() => onError("Could not load your documents.")), [onError]);
  useEffect(() => { void refresh(); }, [refresh, review.id, review.status]);

  async function create() {
    setBusy(true);
    try {
      await generateDocuments(review.id, review.revision);
    } catch {
      onError("This review changed, so documents were not made. Reload and try again.");
    } finally {
      setBusy(false);
      await refresh();
    }
  }
  async function retry(id: string) {
    setBusy(true);
    try { await retryJob(id); } catch { onError("Could not retry. Reload and try again."); } finally { setBusy(false); await refresh(); }
  }

  if (!state) return null;
  const job = state.latestJob;
  // Nothing to show or do until the review is confirmed.
  if (review.status === "draft" && !state.documents.length) return null;
  const canCreate = review.status === "confirmed" && !state.documents.length && job?.status !== "failed";

  return (
    <section className="documents" aria-label="Your documents">
      <h2>Your three documents</h2>
      {state.outOfDate && (
        <p role="status" className="notice">These were made before something you kept changed. Update your review and create them again. Files you already saved will not change.</p>
      )}
      {canCreate && (
        <>
          <p className="muted">Optional. They use only what you confirmed in your review.</p>
          <button className="primary" disabled={busy} onClick={create}>{busy ? "Creating…" : "Create my three documents"}</button>
        </>
      )}
      {job?.status === "failed" && !state.documents.length && (
        <div role="alert" className="notice">
          <p>The documents could not be made. Your review and edits are safe.</p>
          <button className="primary" disabled={busy} onClick={() => retry(job.id)}>Try again</button>
        </div>
      )}
      {state.documents.length > 0 && (
        <>
          <div className="row actions-noprint">
            <button onClick={() => print()}>Print all three</button>
          </div>
          {state.documents.map((d) => (
            <div key={d.id} className="doc-wrap">
              <DocumentPage doc={d} />
              <div className="row actions-noprint"><button onClick={() => print(d.type)}>Print {NAMES[d.type]}</button></div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
