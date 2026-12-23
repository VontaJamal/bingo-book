/**
 * Puts made-up people in the database, to look at the People page before real ones sign up:
 * `npm run people:sample`, and `npm run people:sample -- --remove` to take them out again.
 * Every name starts with "Sample". It only works on a database on this computer, so they can't end up online.
 */
import { existsSync, readFileSync } from "node:fs";
import pg from "pg";
import type { Anime, SavedCategory } from "../lib/catalog.ts";
import { toHandle } from "../lib/handle.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const address = process.env.DATABASE_URL ?? "";
const host = URL.canParse(address) ? new URL(address).hostname : "";
if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) throw new Error("DATABASE_URL isn't a database on this computer");

const PEOPLE = ["Mika", "Theo", "Priya", "Jonas", "Amara", "Kenji", "Lucía", "Sam", "Noor", "Dmitri", "Wren", "Tomás"];
const GRADES = ["S+", "S", "S-", "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "D", "F"];

const catalog = JSON.parse(readFileSync("data/catalog.json", "utf8")) as Record<string, SavedCategory>;
const anime: Anime[] = [...new Map(Object.values(catalog).flatMap((one) => one.anime).map((one) => [one.id, one])).values()];

const client = new pg.Client({ connectionString: address });
await client.connect();
await client.query("BEGIN");
await client.query(`DELETE FROM "user" WHERE id LIKE 'sample-%'`);

if (!process.argv.includes("--remove")) {
  for (const [i, first] of PEOPLE.entries()) {
    const id = toHandle(`Sample ${first}`);
    // The same picks every time, and different ones for each person.
    const seen = Array.from({ length: 6 + i * 5 }, (_, n) => anime[(i * 17 + n * (i + 3)) % anime.length] as Anime);
    const picks = [...new Map(seen.map((one) => [one.id, one])).values()];
    const names = picks.map((one) => `anime-${one.id}`);
    // One of them has only started, so there's a card without a Mt. Rushmore too.
    const isNew = i === PEOPLE.length - 1;
    const board = isNew ? null : {
      four: names.slice(0, 4),
      grades: Object.fromEntries(names.slice(4).map((name, n) => [name, GRADES[(n * 5 + i) % GRADES.length]])),
      was: {},
    };
    const next = anime.filter((one) => !picks.includes(one)).slice(i * 6, i * 6 + 5);
    const watch = next.map((one, n) => ({ ...one, ...(n > 2 && i % 3 !== 2 && { episode: n + i }) }));
    const changed = new Date(Date.now() - i * 7 * 3_600_000);
    await client.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", handle, "isListed", "updatedAt") VALUES ($1, $2, $3, false, $4, true, $5)`,
      [id, `Sample ${first}`, `${id}@example.invalid`, id, changed],
    );
    await client.query(
      `INSERT INTO collection ("userId", board, seen, watch, "updatedAt") VALUES ($1, $2, $3, $4, $5)`,
      [id, board && JSON.stringify(board), JSON.stringify(isNew ? [] : picks), JSON.stringify(isNew ? [] : watch), changed],
    );
    for (const name of names.slice(4, 7)) {
      await client.query(`INSERT INTO activity ("userId", kind, show, at) VALUES ($1, 'graded', $2, $3)`, [id, name, changed]);
    }
  }
}

await client.query("COMMIT");
await client.end();
console.log(process.argv.includes("--remove") ? "Took the sample people out." : `Added ${PEOPLE.length} sample people.`);
