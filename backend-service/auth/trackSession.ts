import type { RequestHandler } from "express";
import { UnauthorizedError } from "express-oauth2-jwt-bearer";
import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import { userSessions } from "../db/schema";
import { ensureUserRecord } from "../users";

/**
 * A JWT is valid until it expires, so the API needs its own list to refuse one
 * earlier. It keeps one row per user and browser, and refuses the tokens issued
 * before that browser was revoked. It does not end the session in Auth0: a new
 * token gives access again.
 *
 * Use it after checkJwt.
 */
export const trackSession: RequestHandler = async (req, res, next) => {
  try {
    const { sub, iat = 0 } = req.auth!.payload;
    const userId = sub!;
    const userAgent = req.get("user-agent") ?? "";
    await ensureUserRecord(userId);

    const [known] = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.userId, userId), eq(userSessions.userAgent, userAgent)));

    if (known?.revokedAt && iat <= known.revokedAt.getTime() / 1000) {
      return next(new UnauthorizedError());
    }

    const [session] = await db
      .insert(userSessions)
      .values({ userId, userAgent, lastSeenAt: new Date() })
      .onConflictDoUpdate({
        target: [userSessions.userId, userSessions.userAgent],
        set: { lastSeenAt: new Date(), revokedAt: null },
      })
      .returning();

    res.locals.sessionId = session.id;
    next();
  } catch (err) {
    next(err);
  }
};
