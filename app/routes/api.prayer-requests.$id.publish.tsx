import { json, type ActionFunctionArgs } from "@remix-run/node";
import { publishRequest } from "~/api/airTableApi";
import { getApiCredential } from "~/services/api-credential.server";

// Server-side proxy for "make this public" -- see
// api.prayer-requests.$id.amen.tsx for why this exists instead of calling
// Django straight from the browser.
export const action = async ({ request, params }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  const id = params.id;
  if (!id) {
    return new Response("Not Found", { status: 404 });
  }

  const credential = await getApiCredential(request);
  const apiUrl = process.env.API_URL as string;
  const result = await publishRequest(id, credential, apiUrl);

  return json(result);
};
