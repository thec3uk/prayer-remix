import { json, type ActionFunctionArgs } from "@remix-run/node";
import { fetchGroups, submitRequest } from "~/api/airTableApi";
import {
  getApiCredential,
  getUserCredential,
} from "~/services/api-credential.server";
import { sessionStorage } from "~/services/auth.server";

// Server-side proxy for submitting a prayer/praise request -- see
// api.prayer-requests.$id.amen.tsx for why the browser never holds a
// Django credential itself.
//
// A resource route (no default export), not the /request page's own action:
// a plain fetch() POST to a page route is handled as a document request, so
// Remix answers with the page's HTML rather than this action's JSON.
export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const data = await request.json();
  const session = await sessionStorage.getSession(
    request.headers.get("cookie")
  );
  const user = session.get("user") ?? null;

  const credential = await getApiCredential(request);
  const apiUrl = process.env.API_URL as string;

  // Never trust a client-supplied group id directly -- re-verify it
  // against the caller's own real groups, using only a real session
  // credential. Django's own validate() backstops this regardless, but a
  // request that can't be verified here is dropped back to a normal public
  // submission rather than forwarded on trust.
  if (data.group) {
    const userCredential = getUserCredential(request);
    if (!userCredential) {
      data.group = undefined;
    } else {
      const groups = await fetchGroups(userCredential, apiUrl);
      if (!groups.some((g) => g.id === data.group)) {
        data.group = undefined;
      }
    }
  }

  const response = await submitRequest(data, user, credential, apiUrl);
  if (!response || !response.ok) {
    console.error(
      "Prayer request submission failed:",
      response?.status,
      response ? await response.text() : "no request data"
    );
    return json({ ok: false }, { status: 502 });
  }
  return json({ ok: true });
};
