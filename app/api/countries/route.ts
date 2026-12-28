import { type Countries, toHere } from "../../../lib/countries";
import { reachOf } from "../../../lib/server/countries";

const DAY_SECONDS = 24 * 60 * 60;

/** Which countries each service has an anime in, and which one the visitor is probably in. Null when nobody knows. */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("anime");
  if (!id || !/^[1-9]\d{0,7}$/.test(id)) return new Response(null, { status: 400 });
  try {
    const services = await reachOf(id);
    const answer: Countries | null = services && { here: toHere(request.headers), services };
    // It has the visitor's country in it, so only their own browser keeps it.
    return Response.json(answer, { headers: { "Cache-Control": answer ? `private, max-age=${DAY_SECONDS}` : "no-store" } });
  } catch (error) {
    console.error("Countries:", error);
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
