import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import { importPKCS8, SignJWT } from "jose";
import { CODE_MINUTES, sendCode, sendsEmail } from "./email";
import { db } from "./db";

const env = process.env;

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

/** The ways to sign in that are set up. The sign-in page shows these and no others. */
export const WAYS = { google: !!google, apple: !!apple, email: sendsEmail };

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  socialProviders: { ...(google && { google }), ...(apple && { apple }) },
  // Apple answers with a form sent from its own site.
  trustedOrigins: apple ? ["https://appleid.apple.com"] : [],
  session: { expiresIn: 60 * 60 * 24 * 60 },
  // Kept in the database because a host may run several copies of the site.
  rateLimit: { storage: "database" },
  onAPIError: { errorURL: "/sign-in" },
  plugins: sendsEmail
    ? [emailOTP({
        expiresIn: CODE_MINUTES * 60,
        storeOTP: "hashed",
        sendVerificationOTP: ({ email, otp }) => sendCode(email, otp),
      })]
    : [],
});

const owners = (env.OWNER_EMAIL ?? "").toLowerCase().split(",").map((email) => email.trim()).filter(Boolean);

/** The person data/anime_list.json belongs to. Everyone else starts with an empty board. */
export const isOwner = (user: { email: string; emailVerified: boolean }) =>
  user.emailVerified && owners.includes(user.email.toLowerCase());
