// Thin client for the MyCompass server. The session token lives in localStorage for the web build;
// the native apps should move it to secure storage before real participants.
const SESSION_KEY = "compass.session";
// Web uses the Vite proxy. Native builds set VITE_API_URL (see build:native) because they have no proxy.
const BASE = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: Record<string, unknown>,
  ) {
    super(typeof body.error === "string" ? body.error : `http_${status}`);
  }
  get code(): string {
    return this.message;
  }
}

export const session = {
  get: () => localStorage.getItem(SESSION_KEY),
  set: (t: string) => localStorage.setItem(SESSION_KEY, t),
  clear: () => localStorage.removeItem(SESSION_KEY),
};

let onSignedOut: () => void = () => {};
export const setSignedOutHandler = (fn: () => void) => (onSignedOut = fn);

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = session.get();
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if (res.status === 401 && token && !path.startsWith("/auth/")) {
    session.clear();
    onSignedOut();
  }
  if (!res.ok) throw new ApiError(res.status, json);
  return json as T;
}

export interface Discovery {
  id: string;
  wording: string;
  type: string;
  status: "proposed" | "confirmed" | "revised" | "rejected";
  revision: number;
}
export interface Message {
  id: string;
  chapter: string;
  body: string;
  created_at: string;
  reflection: { reply: string; skipped?: boolean; discoveries: Discovery[] } | null;
}
export interface Workspace {
  journey: { status: string; activeChapter: string; version: number };
  draft: { chapter: string; text: string; version: number };
  messages: Message[];
  onboarded: boolean;
}
export interface ChapterList {
  journey: { status: string; activeChapter: string; version: number };
  chapters: { id: string; name: string; status: "upcoming" | "in_progress" | "completed" }[];
}

export const requestLink = (email: string) => api<{ ok: true }>("POST", "/auth/request-link", { email });
export const verifyLink = (token: string) => api<{ sessionToken: string }>("POST", "/auth/verify", { token });
export const reviewerSignIn = (email: string, code: string) => api<{ sessionToken: string }>("POST", "/auth/reviewer", { email, code });
export const signOut = () => api<void>("POST", "/auth/sign-out").catch(() => undefined);
export const loadWorkspace = () => api<Workspace>("GET", "/workspace");
export const loadChapters = () => api<ChapterList>("GET", "/chapters");
export const saveDraft = (chapter: string, expectedVersion: number, text: string) =>
  api<{ version: number }>("PUT", `/drafts/${chapter}`, { expectedVersion, text });
export const sendAnswer = (chapter: string, expectedVersion: number, text: string, requestId: string) =>
  api<{ messageId: string; replayed: boolean }>("POST", "/messages", { chapter, expectedVersion, text, requestId });
export const reviewDiscovery = (id: string, expectedRevision: number, action: "confirm" | "edit" | "reject", wording?: string) =>
  api<Discovery>("POST", `/discoveries/${id}/review`, { expectedRevision, action, wording });
export const confirmChapter = (chapter: string, expectedVersion: number) =>
  api<{ unresolvedDiscoveries: number; activeChapter: string; status: string }>("POST", `/chapters/${chapter}/confirm`, { expectedVersion });
export const pauseJourney = (chapter: string, expectedVersion: number) => api<{ version: number }>("POST", "/journey/pause", { chapter, expectedVersion });
export const wrapUp = (expectedVersion: number) => api<{ status: string }>("POST", "/journey/wrap-up", { expectedVersion });
export const resume = (expectedVersion: number) => api<{ status: string }>("POST", "/journey/resume", { expectedVersion });
export const loadPortrait = () => api<{ text: string; version: number }>("GET", "/portrait");
export const savePortrait = (expectedVersion: number, text: string) => api<{ version: number }>("PUT", "/portrait", { expectedVersion, text });

export interface ReviewSection {
  chapter: string;
  name: string;
  text: string;
  edited: boolean;
}
export interface Review {
  id: string;
  revision: number;
  status: "draft" | "confirmed" | "out_of_date" | "superseded";
  version: number;
  sourceChanged: boolean;
  narrative: string;
  sections: ReviewSection[];
}
export interface GeneratedDoc {
  id: string;
  type: "my-base" | "my-focus" | "my-strategy";
  content: string;
}
export interface DocumentsState {
  latestJob: { id: string; status: "running" | "succeeded" | "failed" | "discarded"; attempts: number } | null;
  outOfDate: boolean;
  documents: GeneratedDoc[];
}

export const startReview = () => api<Review>("POST", "/review/start");
export const loadReview = () => api<Review>("GET", "/review");
export const savePassage = (chapter: string, expectedVersion: number, text: string) => api<{ version: number }>("PUT", `/review/passages/${chapter}`, { expectedVersion, text });
export const confirmReview = (expectedVersion: number) => api<{ version: number }>("POST", "/review/confirm", { expectedVersion });
export const refreshReview = () => api<Review>("POST", "/review/refresh");
export const loadDocuments = () => api<DocumentsState>("GET", "/documents");
export const generateDocuments = (reviewId: string, reviewRevision: number) => api<{ id: string; status: string }>("POST", "/documents/generate", { reviewId, reviewRevision });
export const retryJob = (jobId: string) => api<{ id: string; status: string }>("POST", `/documents/jobs/${jobId}/retry`);

export interface ChapterDetail {
  id: string;
  status: "upcoming" | "in_progress" | "completed";
  after: string | null;
  messages: Message[];
}
export const loadChapter = (id: string) => api<ChapterDetail>("GET", `/chapters/${id}`);
export const onboard = () => api<{ onboarded: true }>("POST", "/journey/onboard");
export const askAgain = (messageId: string) => api<unknown>("POST", `/messages/${messageId}/reflect`);
export const skipQuestion = (messageId: string) => api<unknown>("POST", `/messages/${messageId}/skip`);
export const loadFeatures = () => api<{ voice: boolean; email: boolean }>("GET", "/features");
export const exportData = () => api<Record<string, unknown>>("GET", "/account/export");
export const deleteAccount = () => api<void>("DELETE", "/account", { confirm: "DELETE" });

/** Sends one recording to be turned into text. The server keeps neither. */
export async function transcribe(audio: Blob): Promise<string> {
  const res = await fetch(`${BASE}/transcriptions`, {
    method: "POST",
    headers: { "content-type": audio.type || "audio/webm", authorization: `Bearer ${session.get() ?? ""}` },
    body: audio,
  });
  if (!res.ok) throw new ApiError(res.status, {});
  return ((await res.json()) as { text: string }).text;
}
