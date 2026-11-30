import { redirect, type LoaderFunction } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { fetchUserProfile } from "~/api/airTableApi";
import {
  credentialHeaders,
  getUserCredential,
} from "~/services/api-credential.server";
import { sessionStorage } from "~/services/auth.server";
import type { IUserProfile } from "~/types/global.definition";
import { allauthUrl } from "~/utils/allauth-url";

// allauth sends the browser here after ChurchSuite, having logged in Django's
// browser session. Django's session cookie is set on Remix's domain too
// (sub-domain routing, see api-credential.server.ts), so this loader already
// has it: it asks Django who that session belongs to and keeps a display copy
// in Remix's own session for the header. API calls keep using Django's cookie.
//
// allauth adds ?error=... instead when the login failed.
export const loader: LoaderFunction = async ({ request }) => {
  if (new URL(request.url).searchParams.has("error")) {
    return { error: true };
  }

  const credential = getUserCredential(request);
  if (!credential) {
    return { error: true };
  }

  const apiUrl = process.env.API_URL as string;
  const sessionRes = await fetch(allauthUrl(apiUrl, "/auth/session"), {
    headers: credentialHeaders(credential),
  });
  if (!sessionRes.ok) {
    return { error: true };
  }
  const djangoUser = (await sessionRes.json())?.data?.user;
  if (!djangoUser?.username) {
    return { error: true };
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
  const profile = await fetchUserProfile(credential, apiUrl);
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

  return redirect("/prayerwall", {
    headers: { "Set-Cookie": await sessionStorage.commitSession(session) },
  });
};

const AuthCallback = () => {
  useLoaderData<typeof loader>();
  return (
    <p>
      Sorry, something went wrong signing you in. <a href="/">Return home</a>.
    </p>
  );
};

export default AuthCallback;
