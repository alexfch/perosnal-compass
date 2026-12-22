import { useCallback, useEffect, useState } from "react";
import { confirmChapter, loadChapters, loadWorkspace, pauseJourney, wrapUp, type ChapterList, type Workspace as WS } from "./api";
import { Composer } from "./Composer";
import { PortraitView } from "./PortraitView";
import { ReviewView } from "./ReviewView";
import { Thread } from "./Thread";

export function Workspace({ onSignOut }: { onSignOut: () => void }) {
  const [ws, setWs] = useState<WS | null>(null);
  const [ch, setCh] = useState<ChapterList | null>(null);
  const [notice, setNotice] = useState("");
  const [resetKey, setResetKey] = useState(0);

  const reload = useCallback(async () => {
    const [w, c] = await Promise.all([loadWorkspace(), loadChapters()]);
    setWs(w);
    setCh(c);
  }, []);
  useEffect(() => { reload().catch(() => setNotice("Could not reach the server.")); }, [reload]);

  if (!ws || !ch) return <main className="shell"><p>{notice || "Loading…"}</p></main>;
  const { activeChapter, status, version } = ws.journey;
  const activeName = ch.chapters.find((c) => c.id === activeChapter)?.name ?? "";
  const fresh = () => { setResetKey((k) => k + 1); return reload(); };
  const run = (fn: () => Promise<unknown>, ok?: string) => fn().then(() => { if (ok) setNotice(ok); else setNotice(""); return fresh(); }).catch(() => { setNotice("That changed on another device. Showing the latest."); return fresh(); });

  const canWrapUp = status === "in_progress" && activeChapter === "life-vision";
  return (
    <main className="shell workspace">
      <header>
        <h1>MyCompass</h1>
        <button className="link" onClick={onSignOut}>Sign out</button>
      </header>
      <nav aria-label="Chapters">
        <ol className="chapters">
          {ch.chapters.map((c) => <li key={c.id} className={c.status} aria-current={c.status === "in_progress" ? "step" : undefined}>{c.name}<span className="sr"> ({c.status.replace("_", " ")})</span></li>)}
        </ol>
      </nav>
      {notice && <p role="status" className="notice">{notice}</p>}

      {status === "wrapped_for_now" && <PortraitView version={version} onResumed={fresh} onError={setNotice} />}
      {(status === "review_pending" || status === "review_confirmed") && <ReviewView onError={setNotice} />}

      {status === "in_progress" && (
        <>
          <h2>{activeName}</h2>
          <Thread messages={ws.messages.filter((m) => m.chapter === activeChapter)} onChanged={reload} onError={setNotice} />
          <Composer key={`${activeChapter}:${resetKey}`} chapter={activeChapter} initial={ws.draft} onSent={fresh} onError={setNotice} />
          <div className="row actions">
            <button onClick={() => run(() => pauseJourney(activeChapter, version), "Your place is saved. Come back any time.")}>Pause</button>
            {canWrapUp && <button onClick={() => run(() => wrapUp(version))}>Wrap up for now</button>}
            <button onClick={async () => {
              try {
                const r = await confirmChapter(activeChapter, version);
                setNotice(r.unresolvedDiscoveries ? `${activeName} is finished. ${r.unresolvedDiscoveries} suggestion(s) were left unanswered and will not be used.` : "");
                await fresh();
              } catch { setNotice("That changed on another device. Showing the latest."); await fresh(); }
            }}>Finish this chapter</button>
          </div>
        </>
      )}
    </main>
  );
}
