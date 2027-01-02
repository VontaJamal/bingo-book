/**
 * Fills someone's own Village with made-up people, to try it at the size it's for:
 * `npm run villagers:sample -- K7M2Q` with their ID, and a number after it for how many (300 without one).
 * `npm run villagers:sample -- --remove` takes all of them out again, and changes nothing else.
 * It only works on a database on this computer, so they can't end up online.
 */
import { existsSync, readFileSync } from "node:fs";
import pg from "pg";
import type { Anime, SavedCategory } from "../lib/catalog.ts";
import { pairOf } from "../lib/connection.ts";
import { isLocalDatabase } from "../lib/local-database.ts";
import { GRADES } from "../lib/rankings.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const address = process.env.DATABASE_URL ?? "";
if (!isLocalDatabase(address)) throw new Error("DATABASE_URL isn't a database on this computer");

const [first = "", many = "300"] = process.argv.slice(2);
const isRemoving = first === "--remove";
const count = Number(many);
if (!isRemoving && (!/^[A-Z0-9]{5}$/.test(first) || !Number.isInteger(count) || count < 1 || count > 2000)) throw new Error("Say whose Village it is: npm run villagers:sample -- K7M2Q 300");

const NAMES = [
  "Mika", "Theo", "Priya", "Jonas", "Amara", "Kenji", "Lucía", "Sam", "Noor", "Dmitri", "Wren", "Tomás", "Élodie", "Øyvind", "Zoë", "Malik", "Ines", "Hugo", "Yara", "Kofi",
  "Sana", "Bruno", "Aiko", "Leila", "Marcus", "Nia", "Diego", "Freya", "Omar", "Chloe", "Ravi", "Tessa", "Andre", "Hana", "Jamal", "Petra", "Quinn", "Rosa", "Silas", "Uma",
  "Viktor", "Willa", "Xavier", "Yusuf", "Zane", "Bianca", "Caleb", "Dalia", "Elias", "Farah",
];
/** Turns a first name into what people call themselves: each goes around once before any name comes back. */
const STYLES = [
  (name: string) => name, (name: string) => `${name} B.`, (name: string) => `${name.toLowerCase()}_watches`, (name: string) => `Late Night ${name}`,
  (name: string) => `${name} from the back row of the cinema`, (name: string) => `${name.toUpperCase()}!!`, (name: string) => `Just ${name}`, (name: string) => `${name} & the cat`,
];
const GROUP = NAMES.length * STYLES.length;

const catalog = JSON.parse(readFileSync("data/catalog.json", "utf8")) as Record<string, SavedCategory>;
const popular = catalog.popular?.anime ?? [];
/** The same people every time, also when there are more of them. */
function dice(seed: number): (sides: number) => number {
  let at = seed * 2_654_435_761;
  return (sides) => {
    at = Math.imul(at ^ (at >>> 15), 2_246_822_519) + 0x9e3779b9;
    return ((at ^ (at >>> 13)) >>> 0) % sides;
  };
}

const client = new pg.Client({ connectionString: address });
await client.connect();
await client.query("BEGIN");
const { rowCount: removed } = await client.query(`DELETE FROM "user" WHERE id LIKE 'made-up-%' AND email LIKE '%@example.invalid'`);

if (!isRemoving) {
  const { rows: [me] } = await client.query<{ id: string }>(`SELECT id FROM "user" WHERE code = $1`, [first]);
  if (!me) throw new Error(`Nobody here has the ID ${first}`);
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const roll = dice(i + 1);
    const id = `made-up-${i + 1}`;
    const name = `${STYLES[Math.floor(i / NAMES.length) % STYLES.length]!(NAMES[i % NAMES.length]!)}${i >= GROUP ? ` ${Math.floor(i / GROUP) + 1}` : ""}`;
    // Everyone goes for the popular ones first, and some stay closer to those than others.
    const reach = Math.min(popular.length, 30 + roll(popular.length));
    const picks = new Map<number, Anime>();
    const most = 6 + roll(30);
    for (let tries = 0; picks.size < most && tries < 300; tries++) {
      const one = popular[roll(reach)]!;
      picks.set(one.id, one);
    }
    const shows = [...picks.values()];
    // A few haven't filled their Mt. Rushmore.
    const four = shows.slice(0, i % 23 === 22 ? roll(4) : 4);
    const places = shows.map((_, n) => (n < four.length ? 0 : 1 + Math.min(roll(GRADES.length), roll(GRADES.length))));
    const nameOf = (one: Anime) => `anime-${one.id}`;
    const board = { four: four.map(nameOf), grades: Object.fromEntries(shows.flatMap((one, n) => (places[n]! > 0 ? [[nameOf(one), GRADES[places[n]! - 1]]] : []))), was: {} };
    const changed = new Date(now - roll(60 * 24) * 3_600_000);
    await client.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", handle, "isListed", born, "createdAt", "updatedAt") VALUES ($1, $2, $3, false, $1, true, $4, $5, $5)`,
      [id, name, `${id}@example.invalid`, (1975 + roll(30)) * 10_000 + (1 + roll(12)) * 100 + 1 + roll(28), changed],
    );
    await client.query(`INSERT INTO collection ("userId", board, seen, watch, "updatedAt") VALUES ($1, $2, $3, '[]', $4)`, [id, JSON.stringify(board), JSON.stringify(shows), changed]);
    // What the site itself writes when someone who's in the Village saves. See lib/server/taste.ts.
    await client.query(
      `INSERT INTO taste ("userId", anime, show, label, cover, "isMain", place)
       SELECT $1, one.anime, one.show, one.label, one.cover, true, one.place FROM unnest($2::int[], $3::text[], $4::text[], $5::text[], $6::int[]) AS one(anime, show, label, cover, place)`,
      [id, shows.map((one) => one.id), shows.map(nameOf), shows.map((one) => one.title), shows.map((one) => one.cover), places],
    );
    // The first two want to connect, the next two haven't answered yet, and everyone else is connected, over about two years.
    const { a, b } = pairOf(me.id, id);
    const asked = new Date(now - (i < 4 ? i + 1 : 1 + roll(700 * 24)) * 3_600_000);
    const accepted = i < 4 ? null : new Date(Math.min(now, asked.getTime() + roll(48) * 3_600_000));
    await client.query(`INSERT INTO connection (a, b, "askedBy", "askedAt", "acceptedAt") VALUES ($1, $2, $3, $4, $5)`, [a, b, i < 2 || (i > 3 && i % 2 === 0) ? id : me.id, asked, accepted]);
  }
}

await client.query("COMMIT");
await client.end();
console.log(isRemoving ? `Took ${removed} made-up people out.` : `${first} has ${count} made-up people in their Village.`);
