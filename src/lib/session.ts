import axios from "axios";

// What the Auth0 SDK reports when it cannot renew the access token without the user.
const LOGIN_NEEDED = ["login_required", "missing_refresh_token", "invalid_grant"];

/**
 * The session can end in two places: Auth0 refuses to issue a new token, so no
 * request leaves the browser, or the API refuses the token we sent.
 */
export function isSessionOver(error: unknown) {
  if (axios.isAxiosError(error)) return error.response?.status === 401;
  return error instanceof Error && "error" in error && LOGIN_NEEDED.includes(String(error.error));
}
