export interface LinkedCode {
  email: string;
  code: string;
}

/**
 * The link in the email. It carries the same code people can type, so using one uses up the other.
 * What's after the # never reaches a server, so the code stays out of logs.
 */
export const signInLink = (site: string, { email, code }: LinkedCode) =>
  `${site.replace(/\/$/, "")}/sign-in#${new URLSearchParams({ email, code })}`;

/** The address and code in what's after the # of a page's address, or null when they aren't there. */
export function readLink(hash: string): LinkedCode | null {
  const parts = new URLSearchParams(hash.replace(/^#/, ""));
  const email = parts.get("email") ?? "";
  const code = parts.get("code") ?? "";
  return email.includes("@") && /^\d{6}$/.test(code) ? { email, code } : null;
}
