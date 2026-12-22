import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, saveDraft } from "./api";

export type DraftStatus = "saved" | "dirty" | "saving" | "offline" | "conflict";
export interface Conflict {
  serverText: string;
  serverVersion: number;
}

/**
 * Autosaves a draft with the version the server last confirmed. The text is never sent as an answer here.
 * On a stale save the person chooses which text to keep; nothing is overwritten silently.
 */
export function useDraft(chapter: string, initial: { text: string; version: number }, delayMs = 800) {
  const [text, setTextState] = useState(initial.text);
  const [status, setStatus] = useState<DraftStatus>("saved");
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const version = useRef(initial.version);
  const savedText = useRef(initial.text);
  const latest = useRef(initial.text);
  const inflight = useRef<Promise<void> | null>(null);
  const conflictRef = useRef<Conflict | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const save = useCallback(async (): Promise<void> => {
    while (inflight.current) await inflight.current;
    if (conflictRef.current || latest.current === savedText.current) return;
    const mine = latest.current;
    const run = (async () => {
      setStatus("saving");
      try {
        const r = await saveDraft(chapter, version.current, mine);
        version.current = r.version;
        savedText.current = mine;
        setStatus(latest.current === mine ? "saved" : "dirty");
      } catch (e) {
        if (e instanceof ApiError && e.status === 409 && e.code === "version_conflict") {
          const cur = e.body.current as { text: string; version: number };
          conflictRef.current = { serverText: cur.text, serverVersion: cur.version };
          setConflict(conflictRef.current);
          setStatus("conflict");
        } else {
          setStatus("offline");
        }
      }
    })();
    inflight.current = run;
    await run;
    inflight.current = null;
  }, [chapter]);

  const setText = (next: string) => {
    latest.current = next;
    setTextState(next);
    if (conflictRef.current) return;
    setStatus("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = undefined;
      void save();
    }, delayMs);
  };

  // Text typed while a save was running is saved right after it.
  useEffect(() => {
    if (status === "dirty" && !timer.current) void save();
  }, [status, save]);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Save now and wait. Returns the confirmed version, or null when it could not be saved. */
  const flush = async (): Promise<number | null> => {
    clearTimeout(timer.current);
    timer.current = undefined;
    await save();
    return conflictRef.current || latest.current !== savedText.current ? null : version.current;
  };

  const resolve = (keep: "server" | "mine") => {
    const c = conflictRef.current;
    if (!c) return;
    version.current = c.serverVersion;
    savedText.current = c.serverText;
    conflictRef.current = null;
    setConflict(null);
    if (keep === "server") {
      latest.current = c.serverText;
      setTextState(c.serverText);
      setStatus("saved");
    } else {
      setStatus("dirty");
      void save();
    }
  };

  return { text, setText, status, conflict, flush, resolve };
}
