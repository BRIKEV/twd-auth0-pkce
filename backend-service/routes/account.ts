import { Router } from "express";
import { and, desc, eq, isNull } from "drizzle-orm";
import { checkJwt } from "../auth/checkJwt";
import { trackSession } from "../auth/trackSession";
import { db } from "../db/client";
import { users, userSessions } from "../db/schema";

const accountRouter = Router();

accountRouter.use(checkJwt, trackSession);

const profileColumns = {
  displayName: users.name,
  jobTitle: users.jobTitle,
  website: users.website,
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

accountRouter.get("/", async (req, res, next) => {
  try {
    const [profile] = await db
      .select(profileColumns)
      .from(users)
      .where(eq(users.id, req.auth!.payload.sub!));
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

accountRouter.put("/", async (req, res, next) => {
  try {
    const name = text(req.body?.displayName);
    const jobTitle = text(req.body?.jobTitle);
    const website = text(req.body?.website);

    if (!name || name.length > 50) {
      return res.status(400).json({ error: "displayName must have 1 to 50 characters" });
    }
    if (jobTitle.length > 60) {
      return res.status(400).json({ error: "jobTitle must have 60 characters or fewer" });
    }
    if (website && !(URL.canParse(website) && website.startsWith("https://"))) {
      return res.status(400).json({ error: "website must be an https:// address" });
    }

    const [profile] = await db
      .update(users)
      .set({ name, jobTitle, website })
      .where(eq(users.id, req.auth!.payload.sub!))
      .returning(profileColumns);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

// Enough to tell your own browsers apart. The order matters: Edge also says Chrome, and Chrome says Safari.
const BROWSERS = [["Edg/", "Edge"], ["Firefox/", "Firefox"], ["Chrome/", "Chrome"], ["Safari/", "Safari"]];
const SYSTEMS = [["iPhone", "iPhone"], ["iPad", "iPad"], ["Android", "Android"], ["Windows", "Windows"], ["Mac OS X", "macOS"], ["Linux", "Linux"]];
const detect = (options: string[][], userAgent: string) =>
  options.find(([token]) => userAgent.includes(token))?.[1] ?? "Unknown";

accountRouter.get("/sessions", async (req, res, next) => {
  try {
    const rows = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.userId, req.auth!.payload.sub!), isNull(userSessions.revokedAt)))
      .orderBy(desc(userSessions.lastSeenAt), desc(userSessions.id));

    res.json({
      sessions: rows.map(({ id, userAgent, lastSeenAt }) => ({
        id,
        browser: detect(BROWSERS, userAgent),
        system: detect(SYSTEMS, userAgent),
        lastSeenAt,
        current: id === res.locals.sessionId,
      })),
    });
  } catch (err) {
    next(err);
  }
});

accountRouter.delete("/sessions/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === res.locals.sessionId) {
      return res.status(400).json({ error: "Log out to end the current session" });
    }

    const [revoked] = await db
      .update(userSessions)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(userSessions.id, id),
          eq(userSessions.userId, req.auth!.payload.sub!),
          isNull(userSessions.revokedAt),
        ),
      )
      .returning();
    if (!revoked) {
      return res.status(404).json({ error: "This session no longer exists" });
    }
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
});

export { accountRouter };
