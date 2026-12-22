import { useEffect, useState } from "react";
import { loadPortrait, resume, savePortrait } from "./api";

export function PortraitView({ version, onResumed, onError }: { version: number; onResumed: () => void; onError: (m: string) => void }) {
  const [text, setText] = useState("");
  const [pv, setPv] = useState(0);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    loadPortrait().then((p) => { setText(p.text); setPv(p.version); }).catch(() => onError("Could not load your portrait."));
  }, [onError]);

  async function save() {
    try {
      setPv((await savePortrait(pv, text)).version);
      setSaved(true);
    } catch {
      onError("Your portrait changed somewhere else. Reload to see the latest.");
    }
  }
  return (
    <section className="portrait">
      <h2>Your portrait so far</h2>
      <p className="muted">Private to you. Built only from what you kept. Edit it freely. Resuming does not finish any chapter.</p>
      {!text && saved && <p className="muted">Nothing was kept yet, so this is blank. You can write your own.</p>}
      <textarea aria-label="Your portrait" rows={10} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} />
      <div className="row">
        <button disabled={saved} onClick={save}>{saved ? "Saved" : "Save edits"}</button>
        <button className="primary" disabled={!saved} onClick={() => resume(version).then(onResumed).catch(() => onError("Could not resume. Reload and try again."))}>Continue with Life Vision</button>
      </div>
    </section>
  );
}
