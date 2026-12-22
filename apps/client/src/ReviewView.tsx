import { useCallback, useEffect, useState } from "react";
import { ApiError, confirmReview, loadReview, refreshReview, savePassage, startReview, type Review, type ReviewSection } from "./api";
import { DocumentsPanel } from "./DocumentsPanel";

function Passage({ s, editable, onSave }: { s: ReviewSection; editable: boolean; onSave: (chapter: string, text: string) => Promise<void> }) {
  const [text, setText] = useState(s.text);
  useEffect(() => setText(s.text), [s.text]);
  const dirty = text !== s.text;
  return (
    <section className="passage">
      <h3>{s.name}</h3>
      {editable ? (
        <>
          <textarea aria-label={`${s.name} passage`} rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row">
            <button disabled={!dirty} onClick={() => onSave(s.chapter, text)}>{dirty ? "Save this change" : "Saved"}</button>
            {s.edited && <span className="muted">Edited by you</span>}
          </div>
        </>
      ) : (
        <p className="story">{s.text || <span className="muted">Nothing was kept for this part.</span>}</p>
      )}
    </section>
  );
}

export function ReviewView({ onError }: { onError: (m: string) => void }) {
  const [review, setReview] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setReview(await startReview()); // returns the existing review when there is one
    } catch {
      onError("Could not open your review.");
    }
  }, [onError]);
  useEffect(() => { void load(); }, [load]);

  if (!review) return <p>Opening your review…</p>;
  const editable = review.status === "draft";
  const reload = async () => setReview(await loadReview());

  async function save(chapter: string, text: string) {
    try {
      await savePassage(chapter, review!.version, text);
    } catch (e) {
      onError(e instanceof ApiError && e.status === 409 ? "That changed somewhere else. Showing the latest." : "Could not save that change.");
    }
    await reload();
  }
  async function confirm() {
    setBusy(true);
    try {
      await confirmReview(review!.version);
    } catch (e) {
      onError(e instanceof ApiError && e.code === "review_out_of_date" ? "Something you kept has changed. Update the review first." : "That changed somewhere else. Showing the latest.");
    } finally {
      setBusy(false);
      await reload();
    }
  }
  async function update() {
    setBusy(true);
    try { setReview(await refreshReview()); } catch { onError("Could not update the review."); await reload(); } finally { setBusy(false); }
  }

  return (
    <div className="review">
      <h2>Your story</h2>
      {review.status === "confirmed" && <p className="muted">You confirmed this review. It is private to you.</p>}
      {(review.sourceChanged || review.status === "out_of_date") && (
        <div role="status" className="notice">
          <p>Something you kept has changed since this review was made.</p>
          <button className="primary" disabled={busy} onClick={update}>Update my review</button>
        </div>
      )}
      <p className="story">{review.narrative || "Nothing has been kept yet."}</p>

      <h2>By chapter</h2>
      {review.sections.map((s) => <Passage key={s.chapter} s={s} editable={editable} onSave={save} />)}

      {editable && !review.sourceChanged && (
        <div className="row">
          <p className="muted">Does this sound like you? Fix anything that does not, then confirm.</p>
          <button className="primary" disabled={busy} onClick={confirm}>Confirm my review</button>
        </div>
      )}
      <DocumentsPanel review={review} onError={onError} />
    </div>
  );
}
