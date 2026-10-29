import { json, type ActionFunctionArgs } from "@remix-run/node";
import { incrementPrayerCount } from "~/api/airTableApi";
import { getApiCredential } from "~/services/api-credential.server";

// Server-side proxy for "mark as prayed" -- the browser never holds a
// Django credential itself (session or shared), it just POSTs here and
// this loader resolves + uses the right one server-side.
export const action = async ({ request, params }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  const id = params.id;
  if (!id || !/^\d+$/.test(id)) {
    return new Response("Not Found", { status: 404 });
  }

  const credential = await getApiCredential(request);
  const apiUrl = process.env.API_URL as string;
  const prayerCount = await incrementPrayerCount(id, credential, apiUrl);

  return json({ prayer_count: prayerCount });
};
