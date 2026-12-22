import { useState } from "react";
import { deleteAccount, exportData, session } from "./api";

/** Share sheet on phones, where a web view cannot download. A normal download elsewhere. */
async function hand(data: unknown) {
  const file = new File([JSON.stringify(data, null, 2)], "mycompass-data.json", { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function AccountView({ onClose, onDeleted, onError }: { onClose: () => void; onDeleted: () => void; onError: (m: string) => void }) {
  const [word, setWord] = useState("");
  return (
    <section aria-label="Your data">
      <button className="link" onClick={onClose}>← Back</button>
      <h2>Your data</h2>
      <div className="card">
        <h3>Take a copy</h3>
        <p>Your answers, what you kept, your portrait and your documents, as one file.</p>
        <button onClick={() => exportData().then(hand).catch(() => onError("The copy could not be made."))}>Download my data</button>
      </div>
      <div className="card danger">
        <h3>Delete my account</h3>
        <p>This removes your account and everything linked to it. It cannot be undone. Copies you downloaded stay where you saved them.</p>
        <label>
          Type DELETE to confirm
          <input value={word} autoCapitalize="characters" onChange={(e) => setWord(e.target.value)} />
        </label>
        <button disabled={word !== "DELETE"} onClick={() => deleteAccount().then(() => { session.clear(); onDeleted(); }).catch(() => onError("Your account was not deleted. Try again."))}>Delete everything</button>
      </div>
    </section>
  );
}
