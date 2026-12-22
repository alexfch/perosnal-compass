import { useState } from "react";

/** Shown once, before anything personal is saved (PRD FR1, FR9). */
export function Welcome({ onContinue }: { onContinue: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="card welcome">
      <h2>Before you start</h2>
      <p>MyCompass is a conversation in six chapters about your life. You confirm what sounds right, correct what does not, and can stop at any time.</p>
      <ul>
        <li>Your answers are saved on the MyCompass server, so you can come back on another device.</li>
        <li>Compass is an AI model. It reads your answers to reply, and it can get things wrong.</li>
        <li>Other people who sign in cannot see your answers. Whoever runs the server can access it.</li>
        <li>If you record, the audio is turned into text and then deleted.</li>
        <li>Under “Your data” you can download a copy or delete your account.</li>
      </ul>
      <p className="muted">This is a test version and the full privacy notice is not written yet. Use made-up details.</p>
      <button className="primary" disabled={busy} onClick={() => { setBusy(true); void onContinue().finally(() => setBusy(false)); }}>I understand, continue</button>
    </section>
  );
}
