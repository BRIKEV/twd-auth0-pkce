import type { ProfileDraft } from "@/api/account";

export type ProfileErrors = Partial<Record<keyof ProfileDraft, string>>;

// The same rules as backend-service/routes/account.ts
export function validateProfile({ displayName, jobTitle, website }: ProfileDraft) {
  const errors: ProfileErrors = {};
  const name = displayName.trim();
  const url = website.trim();

  if (!name) errors.displayName = "Write the name other people will see.";
  else if (name.length > 50) errors.displayName = "Use 50 characters or fewer.";
  if (jobTitle.trim().length > 60) errors.jobTitle = "Use 60 characters or fewer.";
  if (url && !(url.startsWith("https://") && URL.canParse(url))) {
    errors.website = "Use a full address that starts with https://";
  }
  return errors;
}
