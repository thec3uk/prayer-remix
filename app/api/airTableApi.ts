import type {
  IBibleVerse,
  IC3Group,
  IHomePageContent,
  ILocation,
  IRequest,
  IRequestForm,
  IResource,
  ISetting,
  IUserProfile,
} from "~/types/global.definition";
import type { IRequestFilters } from "./api.definition";
import { mapResponseToPrayerPraiseRequests } from "./requestMapper";
import type { ApiCredential } from "~/services/api-credential.server";

// The shared read token (Authorization: Token) and a per-user headless
// session token (X-Session-Token) authenticate the same Django endpoints
// via two different DRF authenticators -- see ApiCredential.
function credentialHeaders(credential: ApiCredential): Record<string, string> {
  return credential.isSessionToken
    ? { "X-Session-Token": credential.token }
    : { Authorization: `Token ${credential.token}` };
}

export async function fetchRequests(
  { location }: IRequestFilters = {},
  AIRTABLE_PAT: string,
  API_URL: string
): Promise<IRequest[]> {
  const searchParams = new URLSearchParams({ location: location as string });
  const baseurl = `${API_URL}/prayer-requests/`;
  const url = location ? `${baseurl}?${searchParams.toString()}` : baseurl;
  const res = await fetch(url, {
    headers: {
      Authorization: `Token ${AIRTABLE_PAT}`,
    },
  });
  const response = await res.json();
  if (response.detail) {
    throw Error(response.detail);
  }
  return mapResponseToPrayerPraiseRequests(response);
}

// Always called with the visitor's own session credential -- there's no
// meaningful anonymous or shared-token view of "my groups".
export async function fetchGroups(
  credential: ApiCredential,
  API_URL: string
): Promise<IC3Group[]> {
  const res = await fetch(`${API_URL}/groups/`, {
    headers: credentialHeaders(credential),
  });
  if (!res.ok) {
    return [];
  }
  return res.json();
}

// Sibling to fetchRequests rather than an overload of it, so the public
// wall's existing loaders don't need to change at all.
export async function fetchGroupRequests(
  slug: string,
  credential: ApiCredential,
  API_URL: string
): Promise<IRequest[]> {
  const searchParams = new URLSearchParams({ group: slug });
  const res = await fetch(`${API_URL}/prayer-requests/?${searchParams.toString()}`, {
    headers: credentialHeaders(credential),
  });
  const response = await res.json();
  if (response.detail) {
    throw Error(response.detail);
  }
  return mapResponseToPrayerPraiseRequests(response);
}

export async function fetchSettings(
  AIRTABLE_PAT: string,
  API_URL: string
): Promise<ISetting[]> {
  const res = await fetch(`${API_URL}/settings/`);
  const settings = await res.json();
  return settings.map((setting: any) => ({
    enabled: setting.is_enabled,
    text: setting.button_text,
    name: setting.name,
  }));
}

// Keyed by the caller's own credential (GET /user-profile/me/) rather than
// a client-supplied username -- the backend already knows who's asking.
export async function fetchUserProfile(
  credential: ApiCredential,
  API_URL: string
): Promise<{
  name: string;
  digestNotifications: boolean;
  responseNotifications: boolean;
} | null> {
  const res = await fetch(`${API_URL}/user-profile/me/`, {
    headers: credentialHeaders(credential),
  });

  if (!res.ok) {
    return null;
  }

  const profile = await res.json();

  return {
    name: profile.name,
    digestNotifications: profile.enable_digest_notifications,
    responseNotifications: profile.enable_response_notifications,
  };
}

export async function updateUserProfile(
  profile: IUserProfile,
  credential: ApiCredential,
  API_URL: string
): Promise<any> {
  const res = await fetch(`${API_URL}/preferences/update/`, {
    method: "POST",
      headers: {
        ...credentialHeaders(credential),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(profile),
    });

  if (!res.ok) {
    throw new Error(`Failed to save settings: ${res.status}`);
  }

  return res.json();
}

export async function fetchVerses(
  AIRTABLE_PAT: string,
  API_URL: string
): Promise<IBibleVerse[]> {
  const res = await fetch(`${API_URL}/prayer-inspiration/`);
  const verses = await res.json();
  return verses;
}

export async function submitRequest(
  request: IRequestForm,
  user: IUserProfile | null,
  credential: ApiCredential,
  API_URL: string
): Promise<any> {
  if (!request) {
    return false;
  }

  return await fetch(`${API_URL}/prayer-requests/`, {
    method: "POST",
    headers: {
      ...credentialHeaders(credential),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: request?.title,
      type: request.type,
      name: request?.name || "Anon",
      content: request?.prayer,
      location: request?.location,
      user,
      // Django's own validate() re-checks real membership server-side
      // regardless, so a tampered group id here just gets rejected with a
      // 400 -- it can never grant access it shouldn't.
      ...(request.group ? { visibility: "group", group: request.group } : {}),
    }),
  });
}

export async function incrementPrayerCount(
  id: string,
  credential: ApiCredential,
  API_URL: string
): Promise<number> {
  const res = await fetch(
    `${API_URL}/prayer-requests/${id}/increment_prayer_count/`,
    {
      method: "POST",
      headers: {
        ...credentialHeaders(credential),
        "Content-Type": "application/json",
      },
    }
  );

  const data = await res.json();
  return data.prayer_count;
}

export async function fetchLocations(
  AIRTABLE_PAT: string,
  API_URL: string
): Promise<ILocation[]> {
  const res = await fetch(`${API_URL}/locations/`);
  const locations = await res.json();
  if (!locations) return [];
  return locations.map((location: { id: string; name: string }) => ({
    name: location.name,
    id: location.id,
  }));
}

export async function flagRequest(
  id: string,
  credential: ApiCredential,
  API_URL: string
): Promise<boolean> {
  const res = await fetch(`${API_URL}/prayer-requests/${id}/mark_flagged/`, {
    method: "POST",
    headers: {
      ...credentialHeaders(credential),
      "Content-Type": "application/json",
    },
  });

  const data = await res.json();
  return data.flagged_at;
}

export async function publishRequest(
  id: string,
  credential: ApiCredential,
  API_URL: string
): Promise<{ publishedAt: string; isApproved: boolean }> {
  const res = await fetch(`${API_URL}/prayer-requests/${id}/publish/`, {
    method: "POST",
    headers: {
      ...credentialHeaders(credential),
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to publish request: ${res.status}`);
  }

  const data = await res.json();
  return {
    publishedAt: data.published_at,
    isApproved: Boolean(data.is_approved),
  };
}

export async function attachRequestToUser(
  id: string,
  user_id: string,
  AIRTABLE_PAT: string,
  API_URL: string
): Promise<string> {
  const res = await fetch(`${API_URL}/prayer-requests/${id}/attach_to_user/`, {
    method: "POST",
    headers: {
      Authorization: `Token ${AIRTABLE_PAT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: user_id
    }),
  });

  const data = await res.json();
  return data.username;
}

export async function fetchHomePageContent(
  AIRTABLE_PAT: string,
  API_URL: string
): Promise<IHomePageContent> {
  const res = await fetch(`${API_URL}/content/`);
  const content = await res.json();
  const keyValuePairs: KeyValuePair[] = content.map(
    (record: KeyValuePair[]) => {
      return record;
    }
  );
  return {
    subTitle: getValue(keyValuePairs, "page_subtitle"),
    card: {
      title: getValue(keyValuePairs, "card_title"),
      subTitle: getValue(keyValuePairs, "card_subtitle"),
      href: getValue(keyValuePairs, "card_link"),
      text: getValue(keyValuePairs, "card_description"),
      img: "",
    },
    joinGroupUrl: getValue(keyValuePairs, "join_group_url"),
  };
}

export async function fetchResources(
  API_URL: string
): Promise<IResource[]> {
  const res = await fetch(`${API_URL}/resources/`);
  const resources = await res.json();
  return resources;
}

type KeyValuePair = { key: string; value: string };

function getValue(values: KeyValuePair[], key: string, defaultVal = "") {
  return values.find((f) => f.key === key)?.value || defaultVal;
}
