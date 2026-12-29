import { db } from "./db/client";
import { users } from "./db/schema";

/**
 * We only get the sub (userId) from the access token.
 * This makes sure the user exists for the foreign keys.
 */
export async function ensureUserRecord(userId: string) {
  await db.insert(users).values({ id: userId }).onConflictDoNothing();
}
