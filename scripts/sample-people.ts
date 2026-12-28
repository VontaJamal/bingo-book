/**
 * Puts made-up people in the database, to look at the Village before real ones sign up:
 * `npm run people:sample`, and `npm run people:sample -- --remove` to take them out again.
 * Every name starts with "Sample", and their IDs go from SM2PB to SM2PQ. It only works on a database on this computer, so they can't end up online.
 */
import { existsSync, readFileSync } from "node:fs";
import pg from "pg";
import type { Anime, SavedCategory } from "../lib/catalog.ts";
import { toHandle } from "../lib/handle.ts";
import { type Grade, GRADES as SCALE } from "../lib/rankings.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const address = process.env.DATABASE_URL ?? "";
const host = URL.canParse(address) ? new URL(address).hostname : "";
if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("DATABASE_URL isn't a database on this computer");

const PEOPLE = ["Mika", "Theo", "Priya", "Jonas", "Amara", "Kenji", "Lucía", "Sam", "Noor", "Dmitri", "Wren", "Tomás"];
const REASONS = ["Nothing else has made me cry on a train.", "Every rewatch, I find something new.\nThe ending still isn’t topped."];
const GRADES = ["S+", "S", "S-", "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "D", "F"] as const;

const catalog = JSON.parse(readFileSync("data/catalog.json", "utf8")) as Record<string, SavedCategory>;
const anime: Anime[] = [...new Map(Object.values(catalog).flatMap((one) => one.anime).map((one) => [one.id, one])).values()];

const byId = new Map(anime.map((one) => [one.id, one]));
const popular = catalog.popular?.anime ?? [];
/** Dragon Ball, Naruto, Yu Yu Hakusho, One Piece, Fullmetal Alchemist: Brotherhood, Cowboy Bebop, Hunter x Hunter, Bleach, Steins;Gate and Frieren. */
const FAVORITES = [223, 20, 392, 21, 5114, 1, 11061, 269, 9253, 154587].filter((id) => byId.has(id));

/** The favorites that are more than one show, with what the franchise is called and where data/shows.json has its parts. */
const FRANCHISES: Record<number, [label: string, name: string]> = {
  223: ["Dragon Ball", "Dragon Ball (franchise)"], 20: ["Naruto", "Naruto (franchise)"], 392: ["Yu Yu Hakusho", "Yu Yu Hakusho"], 21: ["ONE PIECE", "One Piece"],
  5114: ["Fullmetal Alchemist", "Fullmetal Alchemist: Brotherhood"], 11061: ["Hunter x Hunter", "Hunter x Hunter"], 269: ["Bleach", "Bleach"],
};
const facts = JSON.parse(readFileSync("data/shows.json", "utf8")) as Record<string, { related: { id: number }[] } | undefined>;

const client = new pg.Client({ connectionString: address });
await client.connect();
await client.query("BEGIN");
await client.query(`DELETE FROM "user" WHERE id LIKE 'sample-%'`);

if (!process.argv.includes("--remove")) {
  for (const [i, first] of PEOPLE.entries()) {
    const id = toHandle(`Sample ${first}`);
    // The same picks every time. Neighbors share some, so there's someone alike to find.
    const four = [0, 1, 2, 3].map((n) => FAVORITES[(i + n * (1 + (i % 3))) % FAVORITES.length] as number);
    const graded = Array.from({ length: 6 + i * 4 }, (_, n) => popular[(i * 5 + n * 2) % popular.length] as Anime);
    // The rest of the favorites get grades, so a show's list has more than Mt. Rushmores.
    const others = FAVORITES.filter((id, n) => !four.includes(id) && (n + i) % 4 > 0).map((id) => byId.get(id) as Anime);
    const picks = [...new Map([...four.map((id) => byId.get(id) as Anime), ...others, ...graded].map((one) => [one.id, one])).values()];
    const names = picks.map((one) => `anime-${one.id}`);
    // About a third of the Mt. Rushmore spots stand for a whole franchise.
    const whole = Object.fromEntries(four.flatMap((id, n) => {
      const [label, name] = FRANCHISES[id] ?? [];
      return label && name && (i + n) % 5 < 2 ? [[`anime-${id}`, { label, ids: [...new Set([id, ...(facts[name]?.related ?? []).map((part) => part.id)])], cover: null }]] : [];
    }));
    // One of them has only started. Without a Mt. Rushmore, they shouldn't show up anywhere.
    const isNew = i === PEOPLE.length - 1;
    const board = isNew ? null : {
      four: names.slice(0, 4),
      grades: Object.fromEntries(names.slice(4).map((name, n) => [name, GRADES[(name.length + n * 5 + i) % GRADES.length]])),
      was: {},
      whole,
      // Most of them have a favorite, and half of those say why.
      ...(i % 4 < 3 && { favorite: { name: names[i % 5], ...(i % 2 === 0 && { why: REASONS[(i / 2) % REASONS.length] }) } }),
    };
    const next = anime.filter((one) => !picks.includes(one)).slice(i * 6, i * 6 + 5);
    const watch = next.map((one, n) => ({ ...one, ...(n > 2 && i % 3 !== 2 && { episode: n + i }) }));
    const changed = new Date(Date.now() - i * 7 * 3_600_000);
    await client.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", handle, code, "isListed", "updatedAt") VALUES ($1, $2, $3, false, $4, $5, true, $6)`,
      [id, `Sample ${first}`, `${id}@example.invalid`, id, `SM2P${"BCDFGHJKMNPQ"[i]}`, changed],
    );
    await client.query(
      `INSERT INTO collection ("userId", board, seen, watch, "updatedAt") VALUES ($1, $2, $3, $4, $5)`,
      [id, board && JSON.stringify(board), JSON.stringify(isNew ? [] : picks), JSON.stringify(isNew ? [] : watch), changed],
    );
    // What the site itself writes when someone who's in the Village saves. See lib/server/taste.ts.
    const ranked = new Set(picks.map((one) => one.id));
    for (const [n, one] of (isNew ? [] : picks).entries()) {
      const name = `anime-${one.id}`;
      const place = n < 4 ? 0 : SCALE.indexOf(board?.grades[name] as Grade) + 1;
      // Everything in a franchise counts, except what they ranked by itself.
      const parts = whole[name]?.ids.filter((part) => !ranked.has(part)) ?? [];
      for (const part of parts) ranked.add(part);
      for (const part of [one.id, ...parts]) {
        await client.query(
          `INSERT INTO taste ("userId", anime, show, label, cover, "isMain", place) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [id, part, name, whole[name]?.label ?? one.title, one.cover, part === one.id, place],
        );
      }
    }
    for (const name of names.slice(4, 7)) {
      await client.query(`INSERT INTO activity ("userId", kind, show, at) VALUES ($1, 'graded', $2, $3)`, [id, name, changed]);
    }
  }
}

await client.query("COMMIT");
await client.end();
console.log(process.argv.includes("--remove") ? "Took the sample people out." : `Added ${PEOPLE.length} sample people.`);
