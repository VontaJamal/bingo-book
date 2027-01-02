import { HAS_ACCOUNTS } from "../../../../lib/site";

/** What the sign-in page and the profile use. Better Auth has more, like changing a name without the site's own checks. */
const OPEN = /^\/api\/auth\/(get-session|sign-out|link-social|sign-in\/(social|email-otp)|callback\/(google|apple|discord|twitch|facebook)|email-otp\/send-verification-otp)$/;

const handle = async (request: Request): Promise<Response> => {
  if (!HAS_ACCOUNTS || !OPEN.test(new URL(request.url).pathname)) return new Response(null, { status: 404 });
  const { auth } = await import("../../../../lib/server/auth");
  return auth.handler(request);
};

export { handle as GET, handle as POST };
