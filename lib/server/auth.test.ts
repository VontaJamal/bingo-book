import { memoryAdapter } from "better-auth/adapters/memory";
import { beforeAll, describe, expect, it, vi } from "vitest";

const codes = vi.hoisted(() => new Map<string, string>());
const tables = vi.hoisted(() => ({ user: [], session: [], account: [], verification: [], rateLimit: [] }) as Record<string, { email: string }[]>);

vi.mock("better-auth/adapters/prisma", () => ({ prismaAdapter: () => memoryAdapter(tables) }));
vi.mock("./db", () => ({ db: { user: { findUnique: async ({ where }: { where: { email: string } }) => tables.user?.find(({ email }) => email === where.email) ?? null } } }));
const blocked = vi.hoisted(() => ({ emails: new Set<string>(), users: new Set<string>(), visits: [] as { email: string; token: string | null; seen: string | null }[] }));
vi.mock("./blocked", () => ({ hasBlockedEmail: async (email: string) => blocked.emails.has(email), isBlocked: async (id: string) => blocked.users.has(id),
  BROWSER_COOKIE: "seen", holdIfFamiliar: async ({ email }: { email: string }, visit: { token: string | null; seen: string | null }) => {
    blocked.visits.push({ ...visit, email });
    return visit.token ?? visit.seen;
  } }));
const today = vi.hoisted(() => ({ hasRoom: true }));
vi.mock("./guard", () => ({ isWithin: async () => true, isWithinToday: async () => today.hasRoom }));
vi.mock("./email", () => ({ CODE_MINUTES: 10, hasCodes: true, logsCodes: false, sendCode: async (to: string, code: string) => {
  if (to.startsWith("unreachable")) throw new Error("Not a verified address");
  codes.set(to, code);
} }));

let auth: typeof import("./auth");
beforeAll(async () => {
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("BETTER_AUTH_SECRET", "only-for-this-test-and-long-enough-to-use");
  vi.stubEnv("OWNER_EMAIL", "sam@example.com");
  auth = await import("./auth");
});

async function signIn(email: string, headers: HeadersInit = {}) {
  await auth.auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } });
  const otp = codes.get(email.toLowerCase()) ?? "";
  return (await auth.auth.api.signInEmailOTP({ body: { email, otp }, headers })).user;
}

it("makes no account for someone new who was too young here a moment ago, and lets everyone else in", async () => {
  await expect(signIn("new@example.com", { cookie: "age=under" })).rejects.toMatchObject({ body: { code: "too_young" } });
  expect(tables.user?.some(({ email }) => email === "new@example.com")).toBe(false);

  const user = await signIn("new@example.com");
  expect(user).not.toHaveProperty("born");
  // Whoever has an account is never kept out by it.
  expect((await signIn("new@example.com", { cookie: "age=under" })).id).toBe(user.id);
  tables.user?.splice(0);
});

it("says no email went out once the day's are used up", async () => {
  const ask = () => auth.auth.handler(new Request("http://localhost:3000/api/auth/email-otp/send-verification-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
    body: JSON.stringify({ email: "late@example.com", type: "sign-in" }),
  }));
  today.hasRoom = false;
  expect(await (await ask()).json()).toMatchObject({ code: "code_not_sent" });
  expect(codes.has("late@example.com")).toBe(false);
  today.hasRoom = true;
  expect((await ask()).status).toBe(200);
});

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

it("keeps out who's blocked, and whoever was deleted", async () => {
  const kim = await signIn("kim@example.com");
  blocked.users.add(kim.id);
  await expect(signIn("kim@example.com")).rejects.toMatchObject({ body: { code: "blocked" } });
  blocked.users.clear();
  expect((await signIn("kim@example.com")).id).toBe(kim.id);

  blocked.emails.add("gone@example.com");
  await expect(signIn("gone@example.com")).rejects.toMatchObject({ body: { code: "blocked" } });
  expect(tables.user?.some(({ email }) => email === "gone@example.com")).toBe(false);
});

it("doesn't take throwaway addresses, except from who's here already", async () => {
  await expect(signIn("kim@mailinator.com")).rejects.toMatchObject({ body: { code: "throwaway_email" } });
  tables.user?.push({ id: "old", email: "old@mailinator.com", emailVerified: true, name: "" } as { email: string });
  expect((await signIn("old@mailinator.com")).id).toBe("old");
});

it("knows a browser by its last sign-in, and by the cookie it gets for that", async () => {
  const cookiesOf = (response: Response) => response.headers.getSetCookie().map((line) => line.split(";")[0]!);
  async function signUp(email: string, cookies: string[]) {
    await auth.auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } });
    return auth.auth.handler(new Request("http://localhost:3000/api/auth/sign-in/email-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", cookie: cookies.join("; ") },
      body: JSON.stringify({ email, otp: codes.get(email) }),
    }));
  }
  const first = cookiesOf(await signUp("first@example.com", []));
  expect(blocked.visits.at(-1)).toMatchObject({ email: "first@example.com", token: null, seen: null });
  expect(first.some((cookie) => cookie.includes("seen"))).toBe(false);

  const second = cookiesOf(await signUp("second@example.com", first));
  const { token } = blocked.visits.at(-1)!;
  expect(token).toBeTruthy();
  await signUp("third@example.com", second.filter((cookie) => cookie.includes("seen")));
  expect(blocked.visits.at(-1)).toMatchObject({ email: "third@example.com", token: null, seen: token });
  // Signing in again isn't a new account.
  const visits = blocked.visits.length;
  await signUp("third@example.com", second);
  expect(blocked.visits.length).toBe(visits);
});

describe("on a site for invited people", () => {
  let invited: typeof import("./auth");
  beforeAll(async () => {
    vi.stubEnv("TESTERS", "Kim@example.com, lee@example.com, unreachable@example.com");
    vi.stubEnv("GOOGLE_CLIENT_ID", "app");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    vi.stubEnv("FACEBOOK_CLIENT_ID", "app");
    vi.stubEnv("FACEBOOK_CLIENT_SECRET", "secret");
    for (const name of ["DISCORD", "TWITCH"]) {
      vi.stubEnv(`${name}_CLIENT_ID`, "app");
      vi.stubEnv(`${name}_CLIENT_SECRET`, "secret");
    }
    vi.resetModules();
    invited = await import("./auth");
  });

  const send = (email: string) => invited.auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } });

  it("sends codes to them and the owner only", async () => {
    for (const email of ["kim@example.com", "LEE@example.com", "sam@example.com"]) await expect(send(email)).resolves.toBeTruthy();
    for (const email of ["max@example.com", "kim+two@example.com"]) await expect(send(email)).rejects.toMatchObject({ body: { code: "not_invited" } });
  });

  it("says so when a code can't be sent", async () => {
    const response = await invited.auth.handler(new Request(`http://localhost:3000/api/auth/email-otp/send-verification-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email: "unreachable@example.com", type: "sign-in" }),
    }));
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ code: "code_not_sent" });
  });

  /** Comes back from Facebook as someone with this address, and says where the site sends them. */
  async function fromFacebook(id: string, email?: string, age = "") {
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
    const cookie = start.headers.getSetCookie().map((line) => line.split(";")[0]).concat(age).join("; ");
    const back = await invited.auth.handler(new Request(`http://localhost:3000/api/auth/callback/facebook?code=x&state=${state}`, { headers: { cookie } }));
    vi.unstubAllGlobals();
    return back.headers.get("location");
  }

  it("lets them in with Facebook, and nobody else", async () => {
    expect(await fromFacebook("1", "lee@example.com", "age=under")).toContain("error=too_young");
    expect(await fromFacebook("1", "lee@example.com")).toContain("/me");
    expect(await fromFacebook("2", "max@example.com")).toContain("error=not_invited");
    expect(await fromFacebook("3")).toContain("error=email_not_found");
  });

  it("tells someone who's blocked, also when they come back from Facebook", async () => {
    const lee = tables.user?.find(({ email }) => email === "lee@example.com") as unknown as { id: string };
    blocked.users.add(lee.id);
    expect(await fromFacebook("1", "lee@example.com")).toContain("error=blocked");
    blocked.users.clear();
    expect(await fromFacebook("1", "lee@example.com")).toContain("/me");
  });

  it("doesn't let Facebook into an account that's already there", async () => {
    expect(await fromFacebook("4", "sam@example.com")).toContain("error=account_not_linked");
  });

  /** Comes back from Discord or Twitch with this address, confirmed there or not. */
  async function from(provider: "discord" | "twitch", id: string, email: string | null, isConfirmed: boolean) {
    const start = await invited.auth.handler(new Request("http://localhost:3000/api/auth/sign-in/social", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ provider, callbackURL: "/me", errorCallbackURL: "/sign-in" }),
    }));
    const state = new URL(((await start.json()) as { url: string }).url).searchParams.get("state");
    const claims = { sub: id, email, email_verified: isConfirmed, preferred_username: "someone", picture: "https://example.com/a.jpg" };
    const idToken = ["{\"alg\":\"none\"}", JSON.stringify(claims), "x"].map((part) => Buffer.from(part).toString("base64url")).join(".");
    vi.stubGlobal("fetch", async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes("/users/")) return Response.json({ id, username: "someone", discriminator: "0", avatar: null, email, verified: isConfirmed });
      return Response.json({ access_token: "token", token_type: "bearer", ...(provider === "twitch" && { id_token: idToken }) });
    });
    const cookie = start.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ");
    const back = await invited.auth.handler(new Request(`http://localhost:3000/api/auth/callback/${provider}?code=x&state=${state}`, { headers: { cookie } }));
    vi.unstubAllGlobals();
    return back.headers.get("location");
  }

  it.each(["discord", "twitch"] as const)("takes only a confirmed address from %s", async (provider) => {
    const people = tables.user?.length;
    // Anyone can type somebody else’s address there, and it must not open that account or start one.
    expect(await from(provider, "5", "sam@example.com", false)).toContain("error=email_not_found");
    expect(await from(provider, "5", null, false)).toContain("error=email_not_found");
    expect(await from(provider, "6", "max@example.com", true)).toContain("error=not_invited");
    expect(await from(provider, "7", "sam@example.com", true)).toMatch(/\/me$/);
    expect(tables.user?.length).toBe(people);
  });

  it("connects Google with another address to the account someone is in", async () => {
    await invited.auth.api.sendVerificationOTP({ body: { email: "kim@example.com", type: "sign-in" } });
    const kim = await invited.auth.api.signInEmailOTP({ body: { email: "kim@example.com", otp: codes.get("kim@example.com") ?? "" }, asResponse: true });
    const session = kim.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ");
    const people = tables.user?.length;

    /** Goes to Google and back, and says where the site sends them. */
    async function viaGoogle(path: string, cookie: string) {
      const start = await invited.auth.handler(new Request(`http://localhost:3000/api/auth/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", cookie },
        body: JSON.stringify({ provider: "google", callbackURL: "/me", errorCallbackURL: "/sign-in" }),
      }));
      const state = new URL(((await start.json()) as { url: string }).url).searchParams.get("state");
      const claims = { sub: "g1", email: "relay@example.com", email_verified: true, name: "Kim", iss: "https://accounts.google.com", aud: "app", exp: Math.floor(Date.now() / 1000) + 600 };
      const idToken = ["{\"alg\":\"none\"}", JSON.stringify(claims), "x"].map((part) => Buffer.from(part).toString("base64url")).join(".");
      vi.stubGlobal("fetch", async () => Response.json({ access_token: "token", token_type: "bearer", id_token: idToken }));
      const cookies = [cookie, ...start.headers.getSetCookie().map((line) => line.split(";")[0])].join("; ");
      const back = await invited.auth.handler(new Request(`http://localhost:3000/api/auth/callback/google?code=x&state=${state}`, { headers: { cookie: cookies } }));
      vi.unstubAllGlobals();
      return back.headers.get("location");
    }

    expect(await viaGoogle("sign-in/social", "")).toContain("error=not_invited");
    expect(await viaGoogle("link-social", session)).toMatch(/\/me$/);
    // From now on it opens Kim's account, and it isn't a new one.
    expect(await viaGoogle("sign-in/social", "")).toMatch(/\/me$/);
    expect(tables.user?.length).toBe(people);
  });
});
