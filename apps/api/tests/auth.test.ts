import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";

describe("protected API routes", () => {
  it("rejects company access when no bearer token is supplied", async () => {
    const response = await request(app).get("/api/company");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Sign in required" });
  });

  it("keeps the health endpoint available without authentication", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});
