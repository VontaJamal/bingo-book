import { Resend } from "resend";
import { SITE_NAME } from "../site";

export const CODE_MINUTES = 10;

const { RESEND_API_KEY, EMAIL_FROM, NODE_ENV } = process.env;
const resend = RESEND_API_KEY && EMAIL_FROM ? new Resend(RESEND_API_KEY) : null;

/** While developing, codes are printed in the terminal until email is set up. */
export const sendsEmail = !!resend || NODE_ENV === "development";

export async function sendCode(to: string, code: string): Promise<void> {
  if (!resend || !EMAIL_FROM) {
    console.log(`Sign-in code for ${to}: ${code}`);
    return;
  }
  const { error } = await resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `${code} is your ${SITE_NAME} code`,
    text: `Your code is ${code}\n\nType it on the page where you're signing in. It works for ${CODE_MINUTES} minutes.\n\nIf you didn't ask for this, you can ignore it.`,
  });
  if (error) throw new Error(`The code wasn't sent: ${error.message}`);
}
