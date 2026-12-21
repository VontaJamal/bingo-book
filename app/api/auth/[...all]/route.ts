import { HAS_ACCOUNTS } from "../../../../lib/site";

const handle = async (request: Request): Promise<Response> => {
  if (!HAS_ACCOUNTS) return new Response(null, { status: 404 });
  const { auth } = await import("../../../../lib/server/auth");
  return auth.handler(request);
};

export { handle as GET, handle as POST };
