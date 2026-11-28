import { redirect, type LoaderFunction } from "@remix-run/node";
import {
  credentialHeaders,
  getUserCredential,
} from "~/services/api-credential.server";
import { sessionStorage } from "~/services/auth.server";
import { allauthUrl } from "~/utils/allauth-url";

export const loader: LoaderFunction = async ({ request }) => {
  // Ends Django's browser session (the login) and Remix's display session.
  // Does not log out of ChurchSuite itself.
  const session = await sessionStorage.getSession(request.headers.get("cookie"));
  const headers = new Headers();

  const credential = getUserCredential(request);
  if (credential) {
    const res = await fetch(
      allauthUrl(process.env.API_URL as string, "/auth/session"),
      { method: "DELETE", headers: credentialHeaders(credential) }
    ).catch(() => null);
    // Pass on Django's cookie updates (they're for this shared domain), so the
    // browser drops the old session cookie.
    for (const cookie of res?.headers.getSetCookie() ?? []) {
      headers.append("Set-Cookie", cookie);
    }
  }

  headers.append("Set-Cookie", await sessionStorage.destroySession(session));
  return redirect("/", { headers });
};
