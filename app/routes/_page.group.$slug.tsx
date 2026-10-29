import { useLoaderData } from "@remix-run/react";
import type { LoaderFunction } from "@remix-run/node";
import invariant from "tiny-invariant";
import { fetchGroupRequests, fetchGroups } from "~/api/airTableApi";
import { sessionStorage } from "~/services/auth.server";
import GroupWallLayout from "~/layouts/group-wall/group-wall.layout";
import type { IC3Group, IRequest, IUserProfile } from "~/types/global.definition";

// Deliberately does not use getApiCredential -- that would silently fall
// back to the shared, server-only token when the visitor isn't logged in,
// and there's no meaningful anonymous view of a private group wall.
export const loader: LoaderFunction = async ({ request, params }) => {
  invariant(params.slug, "Expected a group slug");

  const session = await sessionStorage.getSession(
    request.headers.get("cookie")
  );
  const user = session.get("user") ?? null;
  const sessionToken = session.get("session_token");

  if (!sessionToken) {
    return { user: null, group: null, isMember: false, requests: [], slug: params.slug };
  }

  const credential = { token: sessionToken as string, isSessionToken: true };
  const apiUrl = process.env.API_URL as string;

  const groups = await fetchGroups(credential, apiUrl);
  const group = groups.find((g: IC3Group) => g.slug === params.slug) ?? null;

  if (!group) {
    return { user, group: null, isMember: false, requests: [], slug: params.slug };
  }

  const requests = await fetchGroupRequests(group.slug, credential, apiUrl);
  return { user, group, isMember: true, requests, slug: params.slug };
};

const GroupWall = () => {
  const { user, group, isMember, requests, slug } = useLoaderData<{
    user: IUserProfile | null;
    group: IC3Group | null;
    isMember: boolean;
    requests: IRequest[];
    slug: string;
  }>();

  return (
    <GroupWallLayout
      user={user}
      group={group}
      isMember={isMember}
      requests={requests}
      slug={slug}
    />
  );
};

export default GroupWall;
