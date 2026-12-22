import { useState } from "react";
import { requestLink, reviewerSignIn, session } from "./api";

export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [reviewer, setReviewer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (reviewer) {
        session.set((await reviewerSignIn(email, code)).sessionToken);
        onSignedIn();
      } else {
        await requestLink(email);
        setSent(true);
      }
    } catch {
      setError(reviewer ? "Those details did not match." : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <main className="shell card-page">
        <h1>Check your email</h1>
        <p>If {email} is invited, a sign-in link is on its way. It works once and expires in 15 minutes.</p>
        <button className="link" onClick={() => setSent(false)}>Use a different address</button>
      </main>
    );
  }
  return (
    <main className="shell card-page">
      <h1>MyCompass</h1>
      <p>A private conversation about your life. Sign in with the email address you were invited with.</p>
      <form onSubmit={submit}>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {reviewer && (
          <label>
            Reviewer code
            <input type="password" autoComplete="off" required value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
        )}
        <button className="primary" disabled={busy}>{reviewer ? "Sign in" : "Email me a link"}</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="link" onClick={() => setReviewer(!reviewer)}>{reviewer ? "Back to email link" : "App reviewer sign-in"}</button>
    </main>
  );
}
