import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDraft } from "./useDraft";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDraft>;
let api: Api;
function Probe({ initial }: { initial: { text: string; version: number } }) {
  const d = useDraft("reality-map", initial, 10);
  useEffect(() => { api = d; });
  return null;
}
const mount = async (initial = { text: "", version: 0 }) => {
  const el = document.createElement("div");
  await act(async () => createRoot(el).render(<Probe initial={initial} />));
};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("useDraft", () => {
  it("saves with the last confirmed version and moves forward", async () => {
    const f = vi.fn(async () => json(200, { version: 1 }));
    vi.stubGlobal("fetch", f);
    await mount();
    await act(async () => api.setText("hello"));
    let v: number | null = null;
    await act(async () => { v = await api.flush(); });
    expect(v).toBe(1);
    expect(JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ expectedVersion: 0, text: "hello" });
    expect(api.status).toBe("saved");
  });

  it("stops on a stale save, keeps both texts and lets the person choose", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(409, { error: "version_conflict", current: { text: "from laptop", version: 4 } })));
    await mount({ text: "", version: 2 });
    await act(async () => api.setText("from phone"));
    let v: number | null = 99;
    await act(async () => { v = await api.flush(); });
    expect(v).toBeNull(); // nothing may be sent while a conflict is open
    expect(api.status).toBe("conflict");
    expect(api.conflict).toEqual({ serverText: "from laptop", serverVersion: 4 });
    expect(api.text).toBe("from phone");

    await act(async () => api.resolve("server"));
    expect(api.text).toBe("from laptop");
    expect(api.conflict).toBeNull();
  });

  it("goes offline instead of losing the text when the network fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    await mount();
    await act(async () => api.setText("kept"));
    let v: number | null = 99;
    await act(async () => { v = await api.flush(); });
    expect(v).toBeNull();
    expect(api.status).toBe("offline");
    expect(api.text).toBe("kept");
  });
});
