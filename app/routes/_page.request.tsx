import {
  json,
  type ActionFunction,
  type LoaderFunction,
} from "@remix-run/node";
import { sessionStorage } from "~/services/auth.server";
import { useLoaderData } from "@remix-run/react";
import { fetchGroups, fetchLocations, submitRequest } from "~/api/airTableApi";
import { getApiCredential } from "~/services/api-credential.server";
import getEnv from "~/get-env";
import RequestLayout from "~/layouts/request/request.layout";
import type { IC3Group } from "~/types/global.definition";

export const loader: LoaderFunction = async ({ request }) => {
    // Get user from session
  const session = await sessionStorage.getSession(request.headers.get("cookie"));
  const user = session.get("user") ?? null;

    // Get locations
  const env = getEnv();
   const locations = await fetchLocations(
    env.AIRTABLE_PAT as string,
    env.API_URL as string
  );

  // If arriving with ?group=<slug>, resolve it against the visitor's own
  // groups (never trust the slug alone) -- not one of their own groups
  // just falls back to a normal public submission.
  let group: IC3Group | null = null;
  const requestedSlug = new URL(request.url).searchParams.get("group");
  const sessionToken = session.get("session_token");
  if (requestedSlug && sessionToken) {
    const credential = { token: sessionToken as string, isSessionToken: true };
    const groups = await fetchGroups(credential, env.API_URL as string);
    group = groups.find((g: IC3Group) => g.slug === requestedSlug) ?? null;
  }

    return json({ user, locations, group });
};

// Server-side proxy for submitting a request -- see
// api.prayer-requests.$id.amen.tsx for why the browser never holds a
// Django credential itself.
export const action: ActionFunction = async ({ request }) => {
  const data = await request.json();
  const session = await sessionStorage.getSession(
    request.headers.get("cookie")
  );
  const user = session.get("user") ?? null;

  const credential = await getApiCredential(request);
  const apiUrl = process.env.API_URL as string;

  // Never trust a client-supplied group id directly -- re-verify it
  // against the caller's own real groups (same check the loader already
  // does), using only a real session credential. Django's own validate()
  // backstops this regardless, but a request that can't be verified here
  // is dropped back to a normal public submission rather than forwarded
  // on trust.
  if (data.group) {
    const sessionToken = session.get("session_token");
    if (!sessionToken) {
      data.group = undefined;
    } else {
      const groups = await fetchGroups(
        { token: sessionToken as string, isSessionToken: true },
        apiUrl
      );
      const isRealMember = groups.some((g) => g.id === data.group);
      if (!isRealMember) {
        data.group = undefined;
      }
    }
  }

  const response = await submitRequest(data, user, credential, apiUrl);
  return json({ ok: Boolean(response && response.ok) });
};

const PrayerRequestPage = () => {
  const { user, locations, group } = useLoaderData<typeof loader>();

  return (
    <RequestLayout locations={locations} user={user} group={group}></RequestLayout>
  );
};

export default PrayerRequestPage;
