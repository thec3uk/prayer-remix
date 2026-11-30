import { json, type ActionFunction, type LoaderFunction } from "@remix-run/node";
import { sessionStorage } from "~/services/auth.server";
import { useLoaderData } from "@remix-run/react";
import { updateUserProfile } from "~/api/airTableApi";
import { getUserCredential } from "~/services/api-credential.server";
import ManagePreferences from "~/layouts/manage-preferences/manage-preferences.layout";

export const loader: LoaderFunction = async ({request}) => {
      // Get user from session
    const session = await sessionStorage.getSession(request.headers.get("cookie"));
    const user = session.get("user") ?? null;
    return { user };
};

// Server-side proxy for saving notification preferences -- see
// api.prayer-requests.$id.amen.tsx for why the browser never holds a
// Django credential itself.
//
// Preferences belong to the logged-in visitor, so this only ever uses their
// own Django session -- never the shared token, which would act as the
// shared service account rather than the visitor.
export const action: ActionFunction = async ({ request }) => {
  const credential = getUserCredential(request);
  if (!credential) {
    return json({ ok: false }, { status: 401 });
  }

  const profile = await request.json();
  const apiUrl = process.env.API_URL as string;

  try {
    await updateUserProfile(profile, credential, apiUrl);
  } catch (error) {
    console.error(error);
    return json({ ok: false }, { status: 502 });
  }

  // Keep the session's copy in step, since this page's form reads its
  // initial values from it.
  const session = await sessionStorage.getSession(
    request.headers.get("cookie")
  );
  const user = session.get("user");
  if (user) {
    session.set("user", {
      ...user,
      digestNotifications: Boolean(profile.digestNotifications),
      responseNotifications: Boolean(profile.responseNotifications),
    });
  }
  return json(
    { ok: true },
    { headers: { "Set-Cookie": await sessionStorage.commitSession(session) } }
  );
};

export default function AboutPage() {
  const { user } = useLoaderData<typeof loader>();

  return <ManagePreferences user={user}/>;
}
