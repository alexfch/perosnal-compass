import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";

describe("server", () => {
  it("answers the health check", async () => {
    const app = buildApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, service: "mycompass-server" });
    await app.close();
  });
});
