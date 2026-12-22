import { SITE_NAME } from "../site";
import { IS_WORKER } from "./worker";

export const CODE_MINUTES = 10;

const { EMAIL_FROM, NODE_ENV } = process.env;

/** While developing, codes are printed in the terminal. The live site sends them through Cloudflare. */
export const sendsEmail = NODE_ENV === "development" || (IS_WORKER && !!EMAIL_FROM);

interface Sender {
  send(message: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
}

export async function sendCode(to: string, code: string): Promise<void> {
  if (!IS_WORKER || !EMAIL_FROM) {
    console.log(`Sign-in code for ${to}: ${code}`);
    return;
  }
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { EMAIL } = getCloudflareContext().env as unknown as { EMAIL: Sender };
  await EMAIL.send({
    from: EMAIL_FROM,
    to,
    subject: `${code} is your ${SITE_NAME} code`,
    text: `Your code is ${code}\n\nType it on the page where you're signing in. It works for ${CODE_MINUTES} minutes.\n\nIf you didn't ask for this, you can ignore it.`,
  });
}
