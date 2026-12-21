# Bingo Book 📓

**Rank every anime you've ever watched. No exceptions.**

The Bingo Book is where you put your anime on record. Grade every series you've seen from F to S, lock in your Mt. Rushmore (top 4, carved in stone, not debatable), and let the world see where you stand.

## What It Does

- **Mt. Rushmore** — Your top 4 anime. Period. These are your GOATS. Carved in stone, no takebacks.
- **Full Rankings** — Every anime you've watched gets a grade. F through S. No mercy, no participation trophies.
- **Your Profile** — Public page showing your Rushmore, your grades, your taste. Own it.
- **Compare** — See how your rankings stack up against others. Find out who has trash taste.
- **Community** — Debate, argue, defend your picks. If Naruto isn't in your Rushmore, explain yourself.

## The Grading Scale

| Grade | Meaning |
|-------|---------|
| **S** | Masterpiece. Changed you as a person. |
| **A** | Elite. You'd rewatch it tomorrow. |
| **B** | Solid. Respected but not worshipped. |
| **C** | Mid. It existed and you watched it. |
| **D** | Below mid. You finished it out of spite. |
| **F** | Regret. You want those hours back. |

## The Mt. Rushmore Rules

1. Exactly 4 anime. Not 3, not 5. Four.
2. Once carved, you can change it. But everyone sees the edit history. Your flip-flopping is public record.
3. You must be able to defend every pick. If you can't, you don't deserve the Rushmore.

## The Stack

TypeScript · React · Next.js · Prisma · Tailwind CSS

## Status

Early development. The first page is here: one list, `data/anime_list.json`, shown as a Mt. Rushmore and a full set of grades. Profiles, comparing and community come later, and so does Prisma.

## Run It

Needs Node 22 or newer.

```sh
npm install
npm run dev      # http://localhost:3000
npm test         # checks every show lands on the page under its own grade
npm run build    # static site in out/
```

`/pick` is the first piece of the redesign: pick what you've seen from [AniList](https://docs.anilist.co/), by category or by name. The first pages of each category are saved in `data/catalog.json`, and `npm run catalog` refreshes them. Search and "Show more" ask AniList from the browser, so there's no key to set up. Picks are saved in that browser for now.

To change a ranking, edit `data/anime_list.json`. The build fails if a grade isn't on the scale, a show is listed twice, the total is off, or Mt. Rushmore isn't exactly four.

---

*If you don't know what a Bingo Book is, this ain't for you.*
