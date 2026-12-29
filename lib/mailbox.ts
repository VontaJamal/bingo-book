/** Where email to an address ends up: "k.im+two@googlemail.com" is kim@gmail.com. Accounts never go by this, only the look for blocked people does. */
export function mailboxOf(email: string): string {
  const [, name = "", domain = ""] = /^(.*)@(.*)$/.exec(email.trim().toLowerCase()) ?? [];
  const isGmail = domain === "gmail.com" || domain === "googlemail.com";
  const plain = name.replace(/(?<=.)\+.*$/, "");
  return isGmail ? `${plain.replaceAll(".", "")}@gmail.com` : `${plain}@${domain}`;
}

/** Whether an address is from one of these services, or from a part of one, like mail.example.com. */
export function isFrom(email: string, services: ReadonlySet<string>): boolean {
  const parts = email.trim().toLowerCase().replace(/^.*@/, "").split(".");
  return parts.some((_, i) => services.has(parts.slice(i).join(".")));
}
