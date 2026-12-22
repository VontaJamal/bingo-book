/**
 * Saves well-known animation studios to data/studios.json, each with the covers of its
 * most popular anime: `npm run studios`. Check the printed names.
 */
import { writeFile } from "node:fs/promises";

const NAMES = [
  "MADHOUSE", "MAPPA", "ufotable", "bones", "Kyoto Animation", "WIT STUDIO", "Studio Ghibli", "Toei Animation",
  "Studio Pierrot", "A-1 Pictures", "CloverWorks", "Production I.G", "Sunrise", "TRIGGER", "GAINAX", "J.C.STAFF",
  "Shaft", "P.A.WORKS", "WHITE FOX", "david production", "TMS Entertainment", "GONZO", "Studio DEEN", "OLM",
  "Science SARU", "CoMix Wave Films", "Kinema Citrus", "Brain's Base", "Studio Gallop", "Satelight",
];
const BATCH = 5;
const PAUSE_MS = 12_000; // AniList allows 30 lookups a minute, and counts every studio in a batch
const COVERS = 2;

interface Found {
  name: string;
  media: { nodes: { coverImage: { large: string } }[] };
}

const studios: { name: string; covers: string[] }[] = [];
for (let start = 0; start < NAMES.length; start += BATCH) {
  if (start > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  const batch = NAMES.slice(start, start + BATCH);
  const query = `query (${batch.map((_, i) => `$s${i}: String`).join(", ")}) {
    ${batch.map((_, i) => `r${i}: Page(perPage: 5) { studios(search: $s${i}, sort: [SEARCH_MATCH]) { name media(isMain: true, sort: [POPULARITY_DESC], perPage: ${COVERS}) { nodes { coverImage { large } } } } }`).join("\n")}
  }`;
  const response = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: Object.fromEntries(batch.map((name, i) => [`s${i}`, name])) }),
  });
  if (!response.ok) throw new Error(`AniList answered ${response.status}: ${await response.text()}`);
  const { data } = (await response.json()) as { data: Record<string, { studios: Found[] }> };

  batch.forEach((name, i) => {
    const studio = data[`r${i}`]?.studios.find((one) => one.name.toLowerCase() === name.toLowerCase());
    console.log(`${name}  =>  ${studio ? `${studio.name}, ${studio.media.nodes.length} covers` : `NOT FOUND, got ${data[`r${i}`]?.studios.map((one) => one.name).join(", ")}`}`);
    if (studio) studios.push({ name: studio.name, covers: studio.media.nodes.map(({ coverImage }) => coverImage.large) });
  });
}

await writeFile(new URL("../data/studios.json", import.meta.url), `${JSON.stringify(studios, null, 1)}\n`);
console.log(`\n${studios.length} of ${NAMES.length} saved`);
