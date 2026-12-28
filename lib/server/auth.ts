import { createHash } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getIP } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import { importPKCS8, SignJWT } from "jose";
import { AGE_COOKIE, type Born, toAnswer } from "../age";
import { BROWSER_COOKIE, hasBlockedEmail, holdIfFamiliar, isBlocked } from "./blocked";
import { CODE_MINUTES, hasCodes, logsCodes, sendCode } from "./email";
import { db } from "./db";
import { isFrom } from "../mailbox";
import { isWithin, isWithinToday } from "./guard";
import { IS_WORKER } from "./worker";

const env = process.env;

// Without it, the site's address would come from whatever a request says it is.
if (env.NODE_ENV === "production" && !env.BETTER_AUTH_URL) throw new Error("BETTER_AUTH_URL isn't set");

const HOUR = 60 * 60;
const YEAR = 365 * 24 * HOUR;
/** Requests whose code couldn't be sent. Better Auth only logs that, and the page would say to check the inbox. */
const unsent = new WeakSet<Request>();
const SEND_CODE = "/email-otp/send-verification-otp";
const ENTER_CODE = "/sign-in/email-otp";
const CODES_PER_EMAIL = 5;
const CODES_PER_COMPUTER = 20;
/** Resend's free plan sends 100 a day for all of its owner's sites together, so this one leaves room for the others. */
const CODES_PER_DAY = 40;

/** Apple wants a signed token instead of a fixed secret, and takes one that's up to six months old. */
async function appleSecret(clientId: string, teamId: string, keyId: string, privateKey: string) {
  // Hosts keep a variable on one line, so the line breaks in the key arrive as "\n".
  const key = await importPKCS8(privateKey.replace(/\\n/g, "\n"), "ES256");
  return new SignJWT()
    .setProtectedHeader({ alg: "ES256", kid: keyId })
    .setIssuer(teamId)
    .setSubject(clientId)
    .setAudience("https://appleid.apple.com")
    .setIssuedAt()
    .setExpirationTime("180d")
    .sign(key);
}

const google = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
  ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, prompt: "select_account" as const }
  : null;

const apple = env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY
  ? {
      clientId: env.APPLE_CLIENT_ID,
      clientSecret: await appleSecret(env.APPLE_CLIENT_ID, env.APPLE_TEAM_ID, env.APPLE_KEY_ID, env.APPLE_PRIVATE_KEY),
    }
  : null;

const facebook = env.FACEBOOK_CLIENT_ID && env.FACEBOOK_CLIENT_SECRET
  ? { clientId: env.FACEBOOK_CLIENT_ID, clientSecret: env.FACEBOOK_CLIENT_SECRET }
  : null;

const addresses = (list: string | undefined) => (list ?? "").toLowerCase().split(",").map((email) => email.trim()).filter(Boolean);
const owners = addresses(env.OWNER_EMAIL);
const testers = addresses(env.TESTERS);

/** With TESTERS set, only those people and the owner can have an account. */
function refuseStrangers(email: string) {
  if (testers.length > 0 && ![...testers, ...owners].includes(email.trim().toLowerCase())) {
    throw new APIError("FORBIDDEN", { code: "not_invited", message: "This address isn't invited" });
  }
}

/** Nobody gets a new account before saying they're old enough. People who have one are never asked. */
function bornIn(cookie: string | null | undefined): Born | null {
  const answer = toAnswer(cookie);
  return answer === "under" ? null : answer;
}
const askAge = () => new APIError("FORBIDDEN", { code: "age_unknown", message: "Someone new has to say how old they are first" });

/** Nobody new gets in with an address that's gone in ten minutes. The list is only read for someone new. */
async function refuseThrowaway(email: string) {
  const { default: services } = await import("../../data/throwaway-emails.json");
  if (isFrom(email, new Set(services))) throw new APIError("FORBIDDEN", { code: "throwaway_email", message: "That address is from a throwaway service" });
}

const refuse = () => new APIError("FORBIDDEN", { code: "blocked", message: "This account is blocked" });

/** The ways to sign in that are set up. The sign-in page shows these and no others. */
export const WAYS = { google: !!google, apple: !!apple, facebook: !!facebook, email: hasCodes };

/**
 * The ones someone can connect to the account they're in. Facebook doesn't say whether an address
 * was checked, and trusting it here would also let it into any account with the same address.
 */
export const CONNECTABLE = (["google", "apple"] as const).filter((way) => WAYS[way]);

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  socialProviders: { ...(google && { google }), ...(apple && { apple }), ...(facebook && { facebook }) },
  // Apple answers with a form sent from its own site.
  trustedOrigins: apple ? ["https://appleid.apple.com"] : [],
  advanced: {
    // Signing in with Apple can mean a password and a code from another device, which takes longer than the usual five minutes.
    cookies: { state: { attributes: { maxAge: 600 } } },
    // Cloudflare writes this header itself, so nobody can make up an address to get around the limits.
    ...(IS_WORKER && { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } }),
  },
  // `input` keeps a request from setting it, and `returned` keeps it from going out with a session.
  user: { additionalFields: { born: { type: "number", required: false, input: false, returned: false } } },
  session: { expiresIn: 60 * 60 * 24 * 60 },
  // Kept in the database because a host may run several copies of the site.
  rateLimit: { storage: "database", customRules: { [SEND_CODE]: { window: HOUR, max: CODES_PER_COMPUTER } } },
  hooks: {
    // Many computers together could still fill one person's inbox, or keep guessing their code.
    before: createAuthMiddleware(async ({ path, body, getCookie }) => {
      if (path === ENTER_CODE && !bornIn(getCookie(AGE_COOKIE))) {
        // Making the account would be refused below, but by then the code is used up. This checks it and leaves it as it was,
        // and only someone with the right code finds out whether there's an account.
        const { email, otp } = (body ?? {}) as { email?: unknown; otp?: unknown };
        await auth.api.checkVerificationOTP({ body: { email: String(email), otp: String(otp), type: "sign-in" } }).catch((error: unknown) => {
          throw error instanceof APIError && error.body?.code === "USER_NOT_FOUND" ? askAge() : error;
        });
      }
      if (path !== SEND_CODE) return;
      const email = String((body as { email?: unknown } | undefined)?.email).trim().toLowerCase();
      refuseStrangers(email);
      const key = `code:${createHash("sha256").update(email).digest("hex")}`;
      if (!(await isWithin(key, CODES_PER_EMAIL, HOUR))) throw new APIError("TOO_MANY_REQUESTS");
      if (!(await db.user.findUnique({ where: { email }, select: { id: true } }))) await refuseThrowaway(email);
    }),
    after: createAuthMiddleware(async ({ request }) => {
      if (request && unsent.has(request)) throw new APIError("BAD_GATEWAY", { code: "code_not_sent", message: "The code couldn't be sent" });
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async ({ email }, context) => {
          refuseStrangers(email);
          await refuseThrowaway(email);
          if (await hasBlockedEmail(email)) throw refuse();
          const born = bornIn(context?.getCookie(AGE_COOKIE));
          if (!born) throw askAge();
          return { data: { born } };
        },
        after: async (user, context) => {
          // It's in the account now, and the next person at this computer has an age of their own.
          context?.setCookie(AGE_COOKIE, "", { path: "/", maxAge: 0 });
          if (!context || isOwner(user)) return;
          const { authCookies, secret, options, createAuthCookie } = context.context;
          const headers = context.headers ?? new Headers();
          const seen = createAuthCookie(BROWSER_COOKIE, { maxAge: YEAR });
          const key = await holdIfFamiliar(user, {
            // Whoever is blocked still has the cookie of the sign-in that was ended.
            token: (await context.getSignedCookie(authCookies.sessionToken.name, secret)) || null,
            seen: context.getCookie(seen.name) ?? null,
            ip: getIP(headers, options),
            agent: headers.get("user-agent"),
          });
          // Signing in replaces that cookie, so this one stays to know the browser by the next time.
          if (key) context.setCookie(seen.name, key, seen.attributes);
        },
      },
    },
    // Every way to sign in ends here.
    session: { create: { before: async ({ userId }) => { if (await isBlocked(userId)) throw refuse(); } } },
  },
  account: {
    // Google, Apple and Facebook hand these out, and nothing here uses them.
    encryptOAuthTokens: true,
    // Someone who's signed in can connect a Google or Apple account with another address, like one Apple hides.
    accountLinking: { allowDifferentEmails: true },
  },
  onAPIError: { errorURL: "/sign-in" },
  plugins: hasCodes
    ? [emailOTP({
        expiresIn: CODE_MINUTES * 60,
        storeOTP: "hashed",
        async sendVerificationOTP({ email, otp }, context) {
          try {
            if (!logsCodes && !(await isWithinToday("codes", CODES_PER_DAY))) throw new Error("No more emails today");
            await sendCode(email, otp);
          } catch (error) {
            console.error("A code wasn't sent:", error);
            if (context?.request) unsent.add(context.request);
          }
        },
      })]
    : [],
});

/** The person data/anime_list.json belongs to. Everyone else starts with an empty board. */
export const isOwner = (user: { email: string; emailVerified: boolean }) =>
  user.emailVerified && owners.includes(user.email.toLowerCase());
