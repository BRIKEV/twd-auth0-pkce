import { api } from "./client";

export type Profile = {
  displayName: string | null;
  jobTitle: string;
  website: string;
};

export type ProfileDraft = Profile & { displayName: string };

export type Session = {
  id: number;
  browser: string;
  system: string;
  lastSeenAt: string;
  current: boolean;
};

const withToken = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export async function fetchProfile(token: string) {
  const { data } = await api.get<{ profile: Profile }>("/api/account", withToken(token));
  return data.profile;
}

export async function saveProfile(token: string, draft: ProfileDraft) {
  const { data } = await api.put<{ profile: Profile }>("/api/account", draft, withToken(token));
  return data.profile;
}

export async function fetchSessions(token: string) {
  const { data } = await api.get<{ sessions: Session[] }>("/api/account/sessions", withToken(token));
  return data.sessions;
}

export async function revokeSession(token: string, id: number) {
  await api.delete(`/api/account/sessions/${id}`, withToken(token));
}
