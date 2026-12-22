import { useCallback, useEffect, useState } from "react";
import type { CHAPTERS } from "@compass/shared";
import { AccountView } from "./AccountView";
import { ChapterView } from "./ChapterView";
import { FinishPanel } from "./FinishPanel";
import { Welcome } from "./Welcome";
import { confirmChapter, loadChapters, loadFeatures, onboard, loadWorkspace, pauseJourney, wrapUp, type ChapterList, type Workspace as WS } from "./api";
import { Composer } from "./Composer";
import { PortraitView } from "./PortraitView";
import { ReviewView } from "./ReviewView";
import { Thread } from "./Thread";

export function Workspace({ onSignOut }: { onSignOut: () => void }) {
  const [ws, setWs] = useState<WS | null>(null);
  const [ch, setCh] = useState<ChapterList | null>(null);
  const [notice, setNotice] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [view, setView] = useState<"journey" | "account" | (typeof CHAPTERS)[number]["id"]>("journey");
  const [finishing, setFinishing] = useState(false);
  const [voice, setVoice] = useState(false);
  const [skippedOpening, setSkippedOpening] = useState(false);
  useEffect(() => { loadFeatures().then((f) => setVoice(f.voice)).catch(() => undefined); }, []);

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

  const mine = ws.messages.filter((m) => m.chapter === activeChapter);
  const finish = async () => {
    setFinishing(false);
    try {
      await confirmChapter(activeChapter, version);
      setNotice(`${activeName} is finished.`);
    } catch { setNotice("That changed on another device. Showing the latest."); }
    await fresh();
  };
  const canWrapUp = status === "in_progress" && activeChapter === "life-vision";
  return (
    <main className="shell workspace">
      <header>
        <h1>MyCompass</h1>
        <div className="row">
          <button className="link" onClick={() => setView("account")}>Your data</button>
          <button className="link" onClick={onSignOut}>Sign out</button>
        </div>
      </header>
      {!ws.onboarded && view !== "account" ? (
        <Welcome onContinue={() => onboard().then(reload).catch(() => setNotice("Could not reach the server."))} />
      ) : (
        <>
          <nav aria-label="Chapters">
            <ol className="chapters">
              {ch.chapters.map((c, i) => (
                <li key={c.id} className={c.status} aria-current={c.status === "in_progress" ? "step" : undefined}>
                  <button data-tint={i + 1} onClick={() => setView(c.status === "in_progress" ? "journey" : (c.id as (typeof CHAPTERS)[number]["id"]))}>
                    {c.name}<span className="sr"> ({c.status.replace("_", " ")})</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          {notice && <p role="status" className="notice">{notice}</p>}
          {view === "account" && <AccountView onClose={() => setView("journey")} onDeleted={onSignOut} onError={setNotice} />}
          {view !== "account" && view !== "journey" && <ChapterView key={view} id={view} onClose={() => { setView("journey"); void reload(); }} onError={setNotice} />}

          {/* Hidden, not removed, while something else is open, so unsaved typing is never lost. */}
          <div hidden={view !== "journey"}>
            {status === "wrapped_for_now" && <PortraitView version={version} onResumed={fresh} onError={setNotice} />}
            {view === "journey" && (status === "review_pending" || status === "review_confirmed") && <ReviewView onError={setNotice} />}

            {status === "in_progress" && (
              <>
                <h2>{activeName}</h2>
                {!ws.messages.length && !skippedOpening && (
                  <div className="card">
                    <p className="compass">What brought you here today?</p>
                    <button className="link" onClick={() => setSkippedOpening(true)}>Skip this question</button>
                  </div>
                )}
                {!mine.length && (ws.messages.length > 0 || skippedOpening) && <p className="muted">Start wherever you like.</p>}
                <Thread messages={mine} onChanged={reload} onError={setNotice} />
                <Composer key={`${activeChapter}:${resetKey}`} voice={voice} chapter={activeChapter} initial={ws.draft} onSent={fresh} onError={setNotice} />
                {finishing ? (
                  <FinishPanel name={activeName} messages={mine} onFinish={finish} onBack={() => setFinishing(false)} />
                ) : (
                  <div className="row actions">
                    <button onClick={() => run(() => pauseJourney(activeChapter, version), "Your place is saved. Come back any time.")}>Pause</button>
                    {canWrapUp && <button onClick={() => run(() => wrapUp(version))}>Wrap up for now</button>}
                    <button onClick={() => setFinishing(true)}>Finish this chapter</button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </main>
  );
}
