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
export const action: ActionFunction = async ({ request }) => {
  const form = await request.formData();
  const sessionToken = form.get("session_token");
  const username = form.get("username");

  if (!sessionToken || !username) {
    return redirect("/");
  }

  const user: IUserProfile = {
    username: username as string,
    // display defaults to the ChurchSuite username here (no
    // ACCOUNT_USER_DISPLAY customization) -- overwritten below with a real
    // name from Django's User.first_name/last_name when fetchUserProfile
    // succeeds.
    name: (form.get("display") as string) || (username as string),
    email: (form.get("email") as string) || "",
    digestNotifications: true,
    responseNotifications: true,
  };

  // Best-effort: merge in the real display name and saved notification
  // preferences, if available.
  const profile = await fetchUserProfile(
    { token: sessionToken as string, isSessionToken: true },
    process.env.API_URL as string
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
  username: string;
  email: string;
  display: string;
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
        const user = body?.data?.user;
        if (!sessionToken || !user?.username) {
          setError(true);
          return;
        }
        setFields({
          session_token: sessionToken,
          username: user.username,
          email: user.email || "",
          display: user.display || "",
        });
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
