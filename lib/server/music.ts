import { type Music, readMusic, toLookUp } from "../music";

const MOST_STEPS = 4;
const MOST_BYTES = 600_000;
const WAIT_MS = 6000;

/** The start of a page, which is where it says what it is. */
async function startOf(response: Response): Promise<string> {
  if (!response.body) return "";
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    bytes += chunk.byteLength;
    text += decoder.decode(chunk, { stream: true });
    if (bytes > MOST_BYTES) break;
  }
  return text;
}

/**
 * Follows a short link, or finds the number of something on Bandcamp. It only ever asks the addresses `toLookUp` knows,
 * also after a redirect, so nobody can use it to make the server open any other page.
 */
export async function lookUp(pasted: string, ask: typeof fetch = fetch): Promise<Music | null> {
  let next = toLookUp(pasted);
  const signal = AbortSignal.timeout(WAIT_MS);
  for (let step = 0; next && step < MOST_STEPS; step++) {
    // Spotify's short links only redirect for something that isn't a browser.
    const response = await ask(next, { redirect: "manual", signal, headers: { "User-Agent": "curl/8.7.1", Accept: "*/*" } });
    const to = response.headers.get("location");
    if (to) {
      await response.body?.cancel();
      if (!URL.canParse(to, next)) return null;
      const address = new URL(to, next).href;
      next = toLookUp(address);
      if (!next) return readMusic(address);
      continue;
    }
    const page = await startOf(response);
    if (!new URL(next).hostname.endsWith(".bandcamp.com")) return readMusic(page);
    // Its page links to other albums too. Only its own player counts.
    return readMusic(/https:\/\/bandcamp\.com\/EmbeddedPlayer\/[\w=/.-]{1,300}/.exec(page)?.[0] ?? "");
  }
  return null;
}
