import { memoryAdapter } from "better-auth/adapters/memory";
import { beforeAll, expect, it, vi } from "vitest";

const codes = vi.hoisted(() => new Map<string, string>());
const tables = vi.hoisted(() => ({ user: [], session: [], account: [], verification: [], rateLimit: [] }) as Record<string, { email: string }[]>);

vi.mock("better-auth/adapters/prisma", () => ({ prismaAdapter: () => memoryAdapter(tables) }));
vi.mock("./db", () => ({ db: {} }));
vi.mock("./guard", () => ({ isWithin: async () => true }));
vi.mock("./email", () => ({ CODE_MINUTES: 10, sendsEmail: true, sendCode: async (to: string, code: string) => void codes.set(to, code) }));

let auth: typeof import("./auth");
beforeAll(async () => {
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("BETTER_AUTH_SECRET", "only-for-this-test-and-long-enough-to-use");
  vi.stubEnv("OWNER_EMAIL", "sam@example.com");
  auth = await import("./auth");
});

async function signIn(email: string) {
  await auth.auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } });
  const otp = codes.get(email.toLowerCase()) ?? "";
  return (await auth.auth.api.signInEmailOTP({ body: { email, otp } })).user;
}

it("treats every email alias as an account of its own", async () => {
  const plain = await signIn("sam@example.com");
  const alias = await signIn("sam+anime@example.com");
  const dotted = await signIn("s.am@example.com");
  expect(new Set([plain.id, alias.id, dotted.id]).size).toBe(3);
  expect(tables.user?.map(({ email }) => email)).toEqual(["sam@example.com", "sam+anime@example.com", "s.am@example.com"]);

  // Coming back finds the same one, also with capitals.
  expect((await signIn("Sam+Anime@example.com")).id).toBe(alias.id);

  // The owner's list belongs to the plain address only.
  expect([plain, alias, dotted].map((user) => auth.isOwner(user))).toEqual([true, false, false]);
});
