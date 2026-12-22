import { useCallback, useEffect, useState } from "react";
import { CHAPTER_ABOUT, CHAPTERS } from "@compass/shared";
import { loadChapter, type ChapterDetail } from "./api";
import { Thread } from "./Thread";

/** Revisit a finished chapter, or preview a later one. Progress and the current draft are untouched. */
export function ChapterView({ id, onClose, onError }: { id: (typeof CHAPTERS)[number]["id"]; onClose: () => void; onError: (m: string) => void }) {
  const [detail, setDetail] = useState<ChapterDetail | null>(null);
  const load = useCallback(() => { loadChapter(id).then(setDetail).catch(() => onError("Could not open that chapter.")); }, [id, onError]);
  useEffect(load, [load]);
  const name = CHAPTERS.find((c) => c.id === id)!.name;
  return (
    <section className="chapter-view" aria-label={name}>
      <button className="link" onClick={onClose}>← Back</button>
      <h2>{name}</h2>
      <p>{CHAPTER_ABOUT[id]}</p>
      {detail?.status === "upcoming" && <p className="muted">This opens after you finish {detail.after}.</p>}
      {detail?.status === "completed" && (
        <>
          <p className="muted">Finished. You can change what you kept; the chapter stays finished.</p>
          {detail.messages.length ? <Thread messages={detail.messages} onChanged={load} onError={onError} /> : <p className="muted">Nothing was written here.</p>}
        </>
      )}
    </section>
  );
}
