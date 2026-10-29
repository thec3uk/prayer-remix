import { sessionStorage } from "~/services/auth.server";

export type ApiCredential = { token: string; isSessionToken: boolean };

/**
 * Resolves which credential to use for an authenticated Django API call:
 * the signed-in visitor's own per-user session token when they're logged
 * in, otherwise the shared server-only read/write token (never exposed to
 * the browser) -- preserving today's "works without logging in" behavior
 * for viewing the wall and for amen/report/submit.
 */
export async function getApiCredential(
  request: Request
): Promise<ApiCredential> {
  const session = await sessionStorage.getSession(
    request.headers.get("cookie")
  );
  const sessionToken = session.get("session_token");
  if (sessionToken) {
    return { token: sessionToken as string, isSessionToken: true };
  }

  const sharedToken = process.env.AIRTABLE_PAT;
  if (!sharedToken) {
    throw new Error("AIRTABLE_PAT is not configured");
  }
  return { token: sharedToken, isSessionToken: false };
}
