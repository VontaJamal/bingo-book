import { signInLink } from "../sign-in-link";
import { SITE_NAME } from "../site";
import { IS_WORKER } from "./worker";

export const CODE_MINUTES = 10;

const WAIT_MS = 10_000;
const { BETTER_AUTH_URL, EMAIL_FROM, NODE_ENV, RESEND_API_KEY } = process.env;

/** On someone's own computer, codes go in the site's log, also when it runs a finished build. */
export const logsCodes = !IS_WORKER && (NODE_ENV === "development" || /^http:\/\/localhost(:\d+)?\/?$/.test(BETTER_AUTH_URL ?? ""));

/** The live site sends codes through Resend. */
export const hasCodes = logsCodes || !!(EMAIL_FROM && RESEND_API_KEY);

const ENDING = `Both work once, for ${CODE_MINUTES} minutes. If you didn't ask for this, you can ignore it.`;

export async function sendCode(to: string, code: string): Promise<void> {
  const link = signInLink(BETTER_AUTH_URL || "http://localhost:3000", { email: to, code });
  if (logsCodes) {
    console.log(`Sign-in code for ${to}: ${code}\n${link}`);
    return;
  }
  const message = {
    from: `${SITE_NAME} <${EMAIL_FROM}>`,
    to,
    subject: `Sign in to ${SITE_NAME}`,
    text: `Sign in to ${SITE_NAME}:\n${link}\n\nOr type this code on the page where you're signing in: ${code}\n\n${ENDING}`,
    html: `<p><a href="${link.replaceAll("&", "&amp;")}" style="display:inline-block;padding:14px 24px;background:#e8160c;color:#fff;font:bold 18px sans-serif;text-decoration:none">Sign in to ${SITE_NAME}</a></p>
<p style="font:16px sans-serif">Or type this code on the page where you're signing in: <b>${code}</b></p>
<p style="font:16px sans-serif">${ENDING}</p>`,
  };
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(WAIT_MS),
    // Resend refuses requests without a User-Agent, and Cloudflare doesn't add one.
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json", "User-Agent": "anime-site" },
    body: JSON.stringify(message),
  });
  if (response.ok) return;
  // Its name says what's wrong, like daily_quota_exceeded. The rest can repeat the address.
  const { name } = (await response.json().catch(() => ({}))) as { name?: string };
  throw new Error(`Resend answered ${response.status} ${name ?? ""}`);
}
