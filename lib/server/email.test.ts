import { afterEach, expect, it, vi } from "vitest";

const worker = vi.hoisted(() => ({ IS_WORKER: false }));
vi.mock("./worker", () => worker);

async function load(env: { NODE_ENV: string; BETTER_AUTH_URL?: string; EMAIL_FROM?: string }, isWorker = false) {
  vi.resetModules();
  worker.IS_WORKER = isWorker;
  for (const name of ["BETTER_AUTH_URL", "EMAIL_FROM"] as const) vi.stubEnv(name, env[name] ?? "");
  vi.stubEnv("NODE_ENV", env.NODE_ENV);
  const { hasCodes, logsCodes } = await import("./email");
  return { hasCodes, logsCodes };
}

afterEach(() => vi.unstubAllEnvs());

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

it("never logs codes on Cloudflare", async () => {
  const live = { NODE_ENV: "production", BETTER_AUTH_URL: "http://localhost:3000" };
  expect(await load(live, true)).toEqual({ hasCodes: false, logsCodes: false });
  expect(await load({ ...live, EMAIL_FROM: "codes@anime.example" }, true)).toEqual({ hasCodes: true, logsCodes: false });
});

it("sends a link and the code in one email", async () => {
  const send = vi.fn();
  vi.doMock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: { EMAIL: { send } } }) }));
  await load({ NODE_ENV: "production", BETTER_AUTH_URL: "https://anime.example", EMAIL_FROM: "codes@anime.example" }, true);
  await (await import("./email")).sendCode("sam@example.com", "123456");
  const link = "https://anime.example/sign-in#email=sam%40example.com&code=123456";
  expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: "sam@example.com", text: expect.stringContaining(link), html: expect.stringContaining(`href="${link.replace("&", "&amp;")}"`) }));
});
