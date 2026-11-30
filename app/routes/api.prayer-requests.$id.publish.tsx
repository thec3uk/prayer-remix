import { json, type ActionFunctionArgs } from "@remix-run/node";
import { publishRequest } from "~/api/airTableApi";
import { getUserCredential } from "~/services/api-credential.server";

// Server-side proxy for "make this public" -- see
// api.prayer-requests.$id.amen.tsx for why this exists instead of calling
// Django straight from the browser.
//
// Deliberately does not use getApiCredential, which would otherwise fall
// back to the shared, server-only token for an anonymous visitor. Publish
// is an ownership-gated action tied to a specific submitter's identity --
// there's no legitimate anonymous or shared-credential caller for it, so
// a missing login is rejected outright rather than silently substituting a
// privileged fallback credential.
export const action = async ({ request, params }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  const id = params.id;
  if (!id || !/^\d+$/.test(id)) {
    return new Response("Not Found", { status: 404 });
  }

  const credential = getUserCredential(request);
  if (!credential) {
    return new Response("Unauthorized", { status: 401 });
  }

  const apiUrl = process.env.API_URL as string;
  const result = await publishRequest(id, credential, apiUrl);

  return json(result);
};
