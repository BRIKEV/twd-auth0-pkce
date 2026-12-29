import type { ProfileDraft } from "@/api/account";

/**
 * A draft that outlives the trip to the Auth0 login page. That is a full page
 * load, so React state and router state are both gone afterwards.
 * One key per user: somebody else may log in next.
 */
export const draftKey = (userId: string) => `profile-draft:${userId}`;

export const keepDraft = (userId: string, draft: ProfileDraft) =>
  sessionStorage.setItem(draftKey(userId), JSON.stringify(draft));

export const readDraft = (userId: string): ProfileDraft | null =>
  JSON.parse(sessionStorage.getItem(draftKey(userId)) ?? "null");

export const dropDraft = (userId: string) => sessionStorage.removeItem(draftKey(userId));
