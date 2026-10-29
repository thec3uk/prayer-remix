import { json, type ActionFunction, type LoaderFunction } from "@remix-run/node";
import { sessionStorage } from "~/services/auth.server";
import { useLoaderData } from "@remix-run/react";
import { updateUserProfile } from "~/api/airTableApi";
import { getApiCredential } from "~/services/api-credential.server";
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
export const action: ActionFunction = async ({ request }) => {
  const profile = await request.json();
  const credential = await getApiCredential(request);
  const apiUrl = process.env.API_URL as string;

  await updateUserProfile(profile, credential, apiUrl);
  return json({ ok: true });
};

export default function AboutPage() {
  const { user } = useLoaderData<typeof loader>();

  return <ManagePreferences user={user}/>;
}
