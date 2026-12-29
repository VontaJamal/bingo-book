import { toHere } from "../../../lib/home-services";
import { homeServicesOf } from "../../../lib/server/home-services";

const DAY_SECONDS = 24 * 60 * 60;

/** The services that have an anime in the visitor's country. Null when nobody knows. */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("anime");
  if (!id || !/^[1-9]\d{0,7}$/.test(id)) return new Response(null, { status: 400 });
  const here = toHere(request.headers);
  try {
    const services = here && (await homeServicesOf(id, here));
    // It's for the visitor's country, so only their own browser keeps it.
    return Response.json(services, { headers: { "Cache-Control": services ? `private, max-age=${DAY_SECONDS}` : "no-store" } });
  } catch (error) {
    console.error("Streams:", error);
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
