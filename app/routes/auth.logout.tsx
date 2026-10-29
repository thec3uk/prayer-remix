
import { redirect, type LoaderFunction } from "@remix-run/node";
import { sessionStorage } from "~/services/auth.server";

export const loader: LoaderFunction = async ({ request }) => {
    // Destroy the session and redirect to the home page.
    // Will not logout from the third-party provider.

    let session = await sessionStorage.getSession(request.headers.get("cookie"));

    const sessionToken = session.get("session_token");
    if (sessionToken) {
      // Also end Django's session, so the session token can't be reused
      // after this browser session believes it's logged out.
      await fetch(`${process.env.API_URL}/_allauth/app/v1/auth/session`, {
        method: "DELETE",
        headers: { "X-Session-Token": sessionToken },
      }).catch(() => {});
    }

    return redirect("/", {
        headers: { "Set-Cookie": await sessionStorage.destroySession(session) },
    });
}