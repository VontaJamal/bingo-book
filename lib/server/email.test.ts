import { afterEach, expect, it, vi } from "vitest";

const worker = vi.hoisted(() => ({ IS_WORKER: false }));
vi.mock("./worker", () => worker);

async function load(env: { NODE_ENV: string; BETTER_AUTH_URL?: string; EMAIL_FROM?: string; RESEND_API_KEY?: string }, isWorker = false) {
  vi.resetModules();
  worker.IS_WORKER = isWorker;
  for (const name of ["BETTER_AUTH_URL", "EMAIL_FROM", "RESEND_API_KEY"] as const) vi.stubEnv(name, env[name] ?? "");
  vi.stubEnv("NODE_ENV", env.NODE_ENV);
  const { hasCodes, logsCodes } = await import("./email");
  return { hasCodes, logsCodes };
}

const live = { NODE_ENV: "production", BETTER_AUTH_URL: "https://anime.example", EMAIL_FROM: "codes@anime.example", RESEND_API_KEY: "key" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("offers codes on localhost, also with a finished build", async () => {
  expect(await load({ NODE_ENV: "production", BETTER_AUTH_URL: "http://localhost:3000" })).toEqual({ hasCodes: true, logsCodes: true });
});

it("offers codes while developing", async () => {
  expect(await load({ NODE_ENV: "development" })).toEqual({ hasCodes: true, logsCodes: true });
});

it("doesn't offer codes on a real address that can't send them", async () => {
  for (const BETTER_AUTH_URL of ["https://anime.example", "http://localhost.example"]) {
    expect(await load({ NODE_ENV: "production", BETTER_AUTH_URL })).toEqual({ hasCodes: false, logsCodes: false });
  }
});

it("offers codes on a real address only with both a key and a sender", async () => {
  expect(await load(live, true)).toEqual({ hasCodes: true, logsCodes: false });
  expect(await load({ ...live, RESEND_API_KEY: "" }, true)).toEqual({ hasCodes: false, logsCodes: false });
  expect(await load({ ...live, EMAIL_FROM: "" }, true)).toEqual({ hasCodes: false, logsCodes: false });
});

it("never logs codes on Cloudflare", async () => {
  expect((await load({ ...live, BETTER_AUTH_URL: "http://localhost:3000" }, true)).logsCodes).toBe(false);
});

it("sends a link and the code in one email", async () => {
  const send = vi.fn(async (_url: string, _options: RequestInit) => Response.json({ id: "1" }));
  vi.stubGlobal("fetch", send);
  await load(live, true);
  await (await import("./email")).sendCode("sam@example.com", "123456");
  const [url, { headers, body }] = send.mock.calls[0]!;
  expect(url).toBe("https://api.resend.com/emails");
  expect(headers).toMatchObject({ Authorization: "Bearer key", "User-Agent": expect.any(String) });
  const link = "https://anime.example/sign-in#email=sam%40example.com&code=123456";
  expect(JSON.parse(body as string)).toMatchObject({
    from: expect.stringContaining("<codes@anime.example>"),
    to: "sam@example.com",
    text: expect.stringContaining(link),
    html: expect.stringContaining(`href="${link.replace("&", "&amp;")}"`),
  });
});

it("says so when Resend didn't take it, without the address", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ name: "daily_quota_exceeded", message: "sam@example.com" }, { status: 429 }));
  await load(live, true);
  await expect((await import("./email")).sendCode("sam@example.com", "123456")).rejects.toThrow(/^Resend answered 429 daily_quota_exceeded$/);
});
