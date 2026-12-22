import { useEffect, useState } from "react";
import { loadFeatures, requestLink, reviewerSignIn, session, verifyLink } from "./api";

export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [reviewer, setReviewer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [email_on, setEmailOn] = useState(true);
  const [pasted, setPasted] = useState("");
  useEffect(() => { loadFeatures().then((f) => setEmailOn(f.email)).catch(() => undefined); }, []);

  // The phone apps cannot be opened by an emailed link yet, so the link can be pasted here.
  async function usePasted(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const token = pasted.trim().split("token=").pop()!.split("&")[0]!;
    try {
      session.set((await verifyLink(token)).sessionToken);
      onSignedIn();
    } catch {
      setError("That sign-in link has expired or was already used. Request a new one.");
    }
  }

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
        <h1>{email_on ? "Check your email" : "Get your link"}</h1>
        {email_on ? (
          <p>If {email} is invited, a sign-in link is on its way. It works once and expires in 15 minutes.</p>
        ) : (
          <p>This test server does not send email. If {email} is invited, the sign-in link is printed in the server's terminal. It works once and expires in 15 minutes.</p>
        )}
        <form onSubmit={usePasted}>
          <label>
            Or paste the link here
            <input value={pasted} autoCapitalize="off" autoCorrect="off" onChange={(e) => setPasted(e.target.value)} />
          </label>
          <button disabled={!pasted.trim()}>Sign in with this link</button>
        </form>
        {error && <p role="alert" className="error">{error}</p>}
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
