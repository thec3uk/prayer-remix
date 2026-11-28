import { json, type LoaderFunction } from "@remix-run/node";
import { sessionStorage } from "~/services/auth.server";
import { useLoaderData } from "@remix-run/react";
import { fetchGroups, fetchLocations } from "~/api/airTableApi";
import { getUserCredential } from "~/services/api-credential.server";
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
  const userCredential = getUserCredential(request);
  if (requestedSlug && userCredential) {
    const groups = await fetchGroups(userCredential, env.API_URL as string);
    group = groups.find((g: IC3Group) => g.slug === requestedSlug) ?? null;
  }

    return json({ user, locations, group });
};

const PrayerRequestPage = () => {
  const { user, locations, group } = useLoaderData<typeof loader>();

  return (
    <RequestLayout locations={locations} user={user} group={group}></RequestLayout>
  );
};

export default PrayerRequestPage;
