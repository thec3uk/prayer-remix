/**
 * Credentials for Remix's server-side calls to the Django API.
 *
 * Login uses allauth headless's browser client with "sub-domain routing":
 * the API (api.prayer.<domain>) sits under Remix's domain (prayer.<domain>),
 * and Django sets its session and CSRF cookies on prayer.<domain>. So the
 * browser sends Django's own cookies to Remix too, and Remix forwards them.
 * Django's cookie is the single source of truth for who is logged in.
 */

// Django's default cookie names (SESSION_COOKIE_NAME / CSRF_COOKIE_NAME).
const SESSION_COOKIE = "sessionid";
const CSRF_COOKIE = "csrftoken";

export type ApiCredential =
  | { kind: "user"; sessionId: string; csrfToken: string }
  | { kind: "shared"; token: string };

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return undefined;
}

/**
 * The logged-in visitor's Django session, or null when they aren't logged in.
 * Use this for anything that must act as the visitor (group walls, publish).
 */
export function getUserCredential(request: Request): ApiCredential | null {
  const sessionId = readCookie(request, SESSION_COOKIE);
  if (!sessionId) {
    return null;
  }
  return {
    kind: "user",
    sessionId,
    csrfToken: readCookie(request, CSRF_COOKIE) ?? "",
  };
}

/**
 * The visitor's Django session when logged in, otherwise the shared
 * server-only token (never exposed to the browser) -- preserving "works
 * without logging in" for viewing the wall and for amen/report/submit.
 */
export async function getApiCredential(
  request: Request
): Promise<ApiCredential> {
  const user = getUserCredential(request);
  if (user) {
    return user;
  }

  const sharedToken = process.env.AIRTABLE_PAT;
  if (!sharedToken) {
    throw new Error("AIRTABLE_PAT is not configured");
  }
  return { kind: "shared", token: sharedToken };
}

/**
 * Headers that authenticate a server-side request to Django. A forwarded
 * session also carries Django's CSRF token and Remix's origin (in
 * CSRF_TRUSTED_ORIGINS), which SessionAuthentication requires on writes.
 */
export function credentialHeaders(
  credential: ApiCredential
): Record<string, string> {
  if (credential.kind === "shared") {
    return { Authorization: `Token ${credential.token}` };
  }
  const appUrl = (process.env.APP_URL ?? "").replace(/\/+$/, "");
  return {
    Cookie: `${SESSION_COOKIE}=${credential.sessionId}; ${CSRF_COOKIE}=${credential.csrfToken}`,
    "X-CSRFToken": credential.csrfToken,
    Origin: appUrl,
    Referer: `${appUrl}/`,
  };
}
