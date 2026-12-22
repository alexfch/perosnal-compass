import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, session, setSignedOutHandler } from "./api";

const reply = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("api", () => {
  it("sends the session as a bearer token", async () => {
    session.set("abc");
    const f = reply(200, { ok: true });
    vi.stubGlobal("fetch", f);
    await api("GET", "/workspace");
    expect((f.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toMatchObject({ authorization: "Bearer abc" });
  });

  it("signs out when the server says the session is gone", async () => {
    session.set("old");
    const handler = vi.fn();
    setSignedOutHandler(handler);
    vi.stubGlobal("fetch", reply(401, { error: "not_signed_in" }));
    await expect(api("GET", "/workspace")).rejects.toBeInstanceOf(ApiError);
    expect(session.get()).toBeNull();
    expect(handler).toHaveBeenCalledOnce();
  });

  it("does not sign out on a wrong sign-in link", async () => {
    session.set("keep");
    const handler = vi.fn();
    setSignedOutHandler(handler);
    vi.stubGlobal("fetch", reply(401, { error: "link_invalid_or_used" }));
    await expect(api("POST", "/auth/verify", { token: "x" })).rejects.toMatchObject({ code: "link_invalid_or_used" });
    expect(session.get()).toBe("keep");
    expect(handler).not.toHaveBeenCalled();
  });

  it("exposes the conflict body so the draft can be recovered", async () => {
    vi.stubGlobal("fetch", reply(409, { error: "version_conflict", current: { text: "server", version: 3 } }));
    const err = (await api("PUT", "/drafts/reality-map", { expectedVersion: 1, text: "mine" }).catch((e) => e)) as ApiError;
    expect(err.status).toBe(409);
    expect(err.body.current).toEqual({ text: "server", version: 3 });
  });
});
