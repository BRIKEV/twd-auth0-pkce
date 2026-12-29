import supertest from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { checkJwt } from "../auth/checkJwt";
import { db } from "../db/client";
import { users } from "../db/schema";

vi.mock("../auth/checkJwt", () => ({ checkJwt: vi.fn() }));

import app from "../app";

const MAC_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";
const WINDOWS_FIREFOX = "Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0";

const now = () => Math.floor(Date.now() / 1000);
const tokenOf = (sub: string, iat = now()) =>
  (checkJwt as unknown as Mock).mockImplementation((req, _res, next) => {
    req.auth = { payload: { sub, iat } };
    next();
  });

describe("account tests", () => {
  // On 127.0.0.1, where supertest connects. On every address, as supertest does by
  // default, macOS can hand out a port that another program already uses there.
  const server = app.listen(0, "127.0.0.1");
  const request = supertest(server);

  afterAll(() => {
    server.close();
  });

  beforeEach(async () => {
    await db.delete(users); // cascades to notes and sessions
    tokenOf("auth0|marta");
  });

  it("should save and return the profile", async () => {
    const empty = await request.get("/api/account").expect(200);
    expect(empty.body).toEqual({ profile: { displayName: null, jobTitle: "", website: "" } });

    const profile = { displayName: "Marta", jobTitle: "Lead", website: "https://example.com" };
    await request.put("/api/account").send(profile).expect(200, { profile });
    await request.get("/api/account").expect(200, { profile });
  });

  it.each([
    { displayName: " " },
    { displayName: "Marta", website: "example.com" },
    { displayName: "Marta", website: "https://" },
    { displayName: "Marta", jobTitle: "x".repeat(61) },
  ])("should refuse %o", async (body) => {
    await request.put("/api/account").send(body).expect(400);
  });

  it("should list one session per browser and mark the current one", async () => {
    await request.get("/api/notes").set("User-Agent", WINDOWS_FIREFOX).expect(200);
    const { body } = await request.get("/api/account/sessions").set("User-Agent", MAC_CHROME).expect(200);
    expect(body.sessions).toHaveLength(2);
    expect(body.sessions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ browser: "Chrome", system: "macOS", current: true }),
        expect.objectContaining({ browser: "Firefox", system: "Windows", current: false }),
      ]),
    );
  });

  it("should refuse the token of a revoked browser until it logs in again", async () => {
    await request.get("/api/notes").set("User-Agent", WINDOWS_FIREFOX).expect(200);
    const { body } = await request.get("/api/account/sessions").set("User-Agent", MAC_CHROME);
    const other = body.sessions.find((session: { current: boolean }) => !session.current);
    await request.delete(`/api/account/sessions/${other.id}`).set("User-Agent", MAC_CHROME).expect(204);

    const refused = await request.get("/api/notes").set("User-Agent", WINDOWS_FIREFOX).expect(401);
    expect(refused.headers["content-type"]).toContain("text/html");

    tokenOf("auth0|marta", now() + 5);
    await request.get("/api/notes").set("User-Agent", WINDOWS_FIREFOX).expect(200);
  });

  it("should not revoke the current session, nor the one of another user", async () => {
    const { body } = await request.get("/api/account/sessions").set("User-Agent", MAC_CHROME);
    const [{ id }] = body.sessions;
    await request.delete(`/api/account/sessions/${id}`).set("User-Agent", MAC_CHROME).expect(400);
    tokenOf("auth0|leo");
    await request.delete(`/api/account/sessions/${id}`).set("User-Agent", WINDOWS_FIREFOX).expect(404);
  });
});
