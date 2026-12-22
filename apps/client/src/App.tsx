import { useEffect, useState } from "react";
import { session, setSignedOutHandler, signOut, verifyLink } from "./api";
import { SignIn } from "./SignIn";
import { Workspace } from "./Workspace";

export function App() {
  const [signedIn, setSignedIn] = useState(!!session.get());
  const [checking, setChecking] = useState(() => new URLSearchParams(location.search).has("token"));
  const [error, setError] = useState("");

  useEffect(() => {
    setSignedOutHandler(() => setSignedIn(false));
  }, []);

  // Opening the emailed link: trade the one-time token for a session, then remove it from the address bar.
  useEffect(() => {
    const token = new URLSearchParams(location.search).get("token");
    if (!token) return;
    history.replaceState(null, "", location.pathname);
    verifyLink(token)
      .then((r) => { session.set(r.sessionToken); setSignedIn(true); })
      .catch(() => setError("That sign-in link has expired or was already used. Request a new one."))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <main className="shell card-page"><p>Signing you in…</p></main>;
  if (!signedIn) {
    return (
      <>
        {error && <p role="alert" className="error banner">{error}</p>}
        <SignIn onSignedIn={() => setSignedIn(true)} />
      </>
    );
  }
  return <Workspace onSignOut={() => { void signOut(); session.clear(); setSignedIn(false); }} />;
}
