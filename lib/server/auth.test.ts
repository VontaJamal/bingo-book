import { memoryAdapter } from "better-auth/adapters/memory";
import { beforeAll, describe, expect, it, vi } from "vitest";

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

describe("on a site for invited people", () => {
  let invited: typeof import("./auth");
  beforeAll(async () => {
    vi.stubEnv("TESTERS", "Kim@example.com, lee@example.com");
    vi.stubEnv("FACEBOOK_CLIENT_ID", "app");
    vi.stubEnv("FACEBOOK_CLIENT_SECRET", "secret");
    vi.resetModules();
    invited = await import("./auth");
  });

  const send = (email: string) => invited.auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } });

  it("sends codes to them and the owner only", async () => {
    for (const email of ["kim@example.com", "LEE@example.com", "sam@example.com"]) await expect(send(email)).resolves.toBeTruthy();
    for (const email of ["max@example.com", "kim+two@example.com"]) await expect(send(email)).rejects.toMatchObject({ body: { code: "not_invited" } });
  });

  /** Comes back from Facebook as someone with this address, and says where the site sends them. */
  async function fromFacebook(id: string, email?: string) {
    const start = await invited.auth.handler(new Request("http://localhost:3000/api/auth/sign-in/social", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ provider: "facebook", callbackURL: "/me", errorCallbackURL: "/sign-in" }),
    }));
    const state = new URL(((await start.json()) as { url: string }).url).searchParams.get("state");
    vi.stubGlobal("fetch", async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes("debug_token")) return Response.json({ data: { is_valid: true, app_id: "app", user_id: id } });
      if (url.includes("access_token")) return Response.json({ access_token: "token", token_type: "bearer" });
      return Response.json({ id, name: "Someone", email, picture: { data: { url: "https://example.com/a.jpg" } } });
    });
    const cookie = start.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ");
    const back = await invited.auth.handler(new Request(`http://localhost:3000/api/auth/callback/facebook?code=x&state=${state}`, { headers: { cookie } }));
    vi.unstubAllGlobals();
    return back.headers.get("location");
  }

  it("lets them in with Facebook, and nobody else", async () => {
    expect(await fromFacebook("1", "lee@example.com")).toContain("/me");
    expect(await fromFacebook("2", "max@example.com")).toContain("error=not_invited");
    expect(await fromFacebook("3")).toContain("error=email_not_found");
  });

  it("doesn't let Facebook into an account that's already there", async () => {
    expect(await fromFacebook("4", "sam@example.com")).toContain("error=account_not_linked");
  });
});
