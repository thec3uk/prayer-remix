import { useEffect, useState } from "react";
import { redirect, type ActionFunction } from "@remix-run/node";
import { fetchUserProfile } from "~/api/airTableApi";
import { sessionStorage } from "~/services/auth.server";
import type { IUserProfile } from "~/types/global.definition";

// Django has already completed the ChurchSuite OAuth2 exchange and set its
// own session cookie by the time the browser lands here (auth.login.tsx
// started that server-to-server). Remix can't read Django's cookie
// directly -- it's a different origin -- so the component below makes one
// credentialed fetch to Django's headless "session" endpoint to read the
// login back out as a portable session token, then hands it to this
// route's own action (a same-origin POST) to store in Remix's session.
//
// The action never trusts the identity fields (username/email/display)
// the form POSTs -- those are just what the client *claims*, and this is
// a public endpoint anyone could POST to directly. It independently
// re-presents the session token to Django's session-check endpoint and
// builds the user strictly from what Django verifies it to be. A POST
// carrying a forged or stolen-but-invalid token is rejected outright; one
// carrying someone else's real, valid token would correctly log this
// browser in as that other (real, Django-authenticated) account -- the
// same thing directly using that token anywhere else would do.
export const action: ActionFunction = async ({ request }) => {
  // Reject cross-site submissions -- this form is only ever auto-submitted
  // by this same page, so a legitimate POST always carries a matching
  // Origin header.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return redirect("/");
  }

  const form = await request.formData();
  const sessionToken = form.get("session_token");
  if (!sessionToken) {
    return redirect("/");
  }

  const apiUrl = process.env.API_URL as string;
  const sessionRes = await fetch(`${apiUrl}/_allauth/app/v1/auth/session`, {
    headers: { "X-Session-Token": sessionToken as string },
  });
  if (!sessionRes.ok) {
    return redirect("/");
  }
  const djangoUser = (await sessionRes.json())?.data?.user;
  if (!djangoUser?.username) {
    return redirect("/");
  }

  const user: IUserProfile = {
    username: djangoUser.username,
    // display defaults to the ChurchSuite username here (no
    // ACCOUNT_USER_DISPLAY customization) -- overwritten below with a real
    // name from Django's User.first_name/last_name when fetchUserProfile
    // succeeds.
    name: djangoUser.display || djangoUser.username,
    email: djangoUser.email || "",
    digestNotifications: true,
    responseNotifications: true,
  };

  // Best-effort: merge in the real display name and saved notification
  // preferences, if available.
  const profile = await fetchUserProfile(
    { token: sessionToken as string, isSessionToken: true },
    apiUrl
  );
  if (profile) {
    if (profile.name) {
      user.name = profile.name;
    }
    user.digestNotifications = profile.digestNotifications;
    user.responseNotifications = profile.responseNotifications;
  }

  const session = await sessionStorage.getSession(
    request.headers.get("cookie")
  );
  session.set("user", user);
  session.set("session_token", sessionToken);

  return redirect("/prayerwall", {
    headers: { "Set-Cookie": await sessionStorage.commitSession(session) },
  });
};

type CallbackFields = {
  session_token: string;
};

const AuthCallback = () => {
  const [error, setError] = useState(false);
  const [fields, setFields] = useState<CallbackFields | null>(null);

  useEffect(() => {
    const apiUrl = (window as any).ENV?.API_URL as string | undefined;
    if (!apiUrl) {
      setError(true);
      return;
    }

    fetch(`${apiUrl}/_allauth/app/v1/auth/session`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((body) => {
        const sessionToken = body?.meta?.session_token;
        if (!sessionToken) {
          setError(true);
          return;
        }
        // Only the token is submitted -- the action independently
        // re-verifies it against Django and derives the real identity
        // from that, rather than trusting anything else this client-side
        // fetch read out of the response.
        setFields({ session_token: sessionToken });
      })
      .catch(() => setError(true));
  }, []);

  useEffect(() => {
    if (!fields) return;
    const form = document.getElementById(
      "complete-login"
    ) as HTMLFormElement | null;
    form?.submit();
  }, [fields]);

  if (error) {
    return (
      <p>
        Sorry, something went wrong signing you in. <a href="/">Return home</a>.
      </p>
    );
  }

  return (
    <>
      <p>Signing you in&hellip;</p>
      {fields && (
        <form id="complete-login" method="post" style={{ display: "none" }}>
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
        </form>
      )}
    </>
  );
};

export default AuthCallback;
