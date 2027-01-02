# Kageville

**Rank every anime you've ever watched. No exceptions.**

Kageville is where you put your anime on record. Grade every series you've seen from F to S, lock in your Mt. Rushmore (top 4, carved in stone, not debatable), and let the world see where you stand.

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

Early development. The rankings, a page for every anime, Discover and a watch list work, starting from one list, `data/anime_list.json`. Accounts work once they're set up (see below). Comparing and community come later.

## Run It

Needs Node 22 or newer.

```sh
npm install
npm run dev      # http://localhost:3000
npm test         # checks the list, the grades and the catalog
npm run build
```

The pages:

- `/`: your rankings. Mt. Rushmore, then every grade. Drag a show to regrade it, with an undo, or click it to open its page. An empty place on Mt. Rushmore is a button that opens a wall of covers to pick from. A show's own page has a button under its grade that puts it up. A show going on Mt. Rushmore can stand for its whole franchise, with the cover you pick. Shows without a grade yet wait at the top. A grade with nothing in it has no row: the whole scale shows up at the left while a cover is dragged. What to watch next goes under the grades, unless every grade has something in it.
- `/grade`: grade what you picked, one show at a time, from the rankings. A tap or a typed grade brings up the next one, and at the end they're all in the rankings. Skipped shows wait there under "Not graded yet".
- `/discover`: every anime you haven't graded, by suggestion, category, studio or name. The suggestions come from everything you've graded: what fans of your high grades also like, closest to your taste first, and less of what's like your low grades. The first row is from all of it, and the next ones are from your best shows. The rows of suggestions, studios and shows that aren't out yet keep loading more as they're scrolled. One button at the top shows every category, and someone can pick as many as they want: then it only shows what's in all of them (`lib/pick-categories.ts`). Picking one shows what's coming soon in it, a row for each type of show (`lib/rows.ts`), then everything. Transformations and Ki, Chakra & Nen are picked by hand in `lib/main-character.ts`. The + on a cover asks whether you've seen it, are watching it or want to watch it, or hides it. On one that isn't out yet it only offers to wait for it, or hides it. Pointing at a cover shows the whole name and what it's about. The cover also rises, swings the way the pointer was going and drifts with it, and the ones beside it step aside (`app/browse/lively.ts`). Only what's drawn moves, never what the pointer is on, and nothing moves for people who ask their device for less motion. A search also finds what you've graded, with the grade. "Grade it" opens over the page (`app/grade/use-grader.tsx`), and so does grading everything that was marked. Afterwards the page is as it was, with the grade on the cover. The suggestions only take the new grade into account on the next visit, so nothing moves.
- `/discover?mark=seen`: the same page, ready for marking many shows as seen.
- `/discover?studio=<name>`: everything one animation studio made, by genre, with your grades on the ones you know.
- `/discover?show=hidden`: the shows you've hidden, to bring them back. A hidden show and its other seasons are never suggested, but a search still finds them.
- `/manga`: the same rankings for manga, apart from the ones for anime. Until there are four on Mt. Rushmore, it has every manga in the catalog to pick from, and a tapped cover flies up into its place. `app/manga` has the pages, `lib/shelf.ts` what's saved and `lib/manga.ts` the catalog. What's saved goes inside the board's column, like the hidden shows.
- `/manga/list`: what someone is reading, with the chapter they're on, and what they want to read. For people into both, it's one page with the watch list at `/watch`, called "My list".
- `/manga/discover`, `/manga/title?id=<id>` and `/manga/grade`: the manga to find, one manga, and grading the ones marked as read. Someone says in their account box whether they're into anime, manga or both. Only people into both get a link from one side to the other.
- `/news`: new trailers, seasons, films, anime and manga. Your shows and their franchises come first, then upcoming anime that's close to what you grade highly. Every story opens on the site that wrote it.
- `/watch`: what you're watching, with the episode you're on, what you want to watch, and what isn't out yet, with its release as far as it's known. You change the episode on the show's own page. A show is there once, at the season you're on.
- `/show/<name>`: one show from the list, with its grade, the latest news about it, who else is into it, seasons and films.
- `/sign-in` and `/me`: signing in, and the profile people land on. Only there when accounts are set up.
  Someone new first builds that page, right after they sign in and say when they were born (`app/me/onboarding`): what they're into, their four from a wall of covers, a few grades, a name, and whether the Village can show them. Each answer lands on a copy of their page beside the question. Whatever they did before they signed in, like picking their four on the landing page, isn't asked again (`lib/onboarding.ts`). Everything but the name can be skipped, each pick is saved right away, and the browser's Back button goes back a question. Nobody under 18 is asked about the Village, and neither is someone who's only into manga, because it's about anime.
  After that it asks for one thing, the four. Whatever else isn't there yet is a small button under them. The link, the ID and a picture of their fours are under "Share", and the address someone signed in with is under their name, because another Google account makes another profile.
  The picture is for posting or sending (`app/profile/picture-dialog.tsx`). Someone into both gets their two Mt. Rushmores in one, or either one alone, or their four favorites ever. Only a whole four can be in it. It's drawn in their browser and not kept or sent anywhere by the site, and nobody under 18 gets "Share", so they don't get it either. AniList lets a browser save a drawing of its covers only when they're asked for in a certain way, which `load` in `app/profile/draw-picture.ts` does.
  The profile has one all-time favorite on top, separate from Mt. Rushmore. It's any anime, or its whole franchise, with an optional line or a few on why. It's picked from a search on that page, like Mt. Rushmore and the watch list there, or at the bottom of a show's own page, and kept inside the board, so it needs no table of its own (`Favorite` in `lib/board.ts`).
  Under Mt. Rushmore, they can paste a link to a song, album or playlist from a music service: Spotify, Apple Music, YouTube, YouTube Music, SoundCloud, Amazon Music, TIDAL, Deezer, Audiomack, Mixcloud or Bandcamp. It's at the top of the profile other people see, in the service's own player, and starts when someone presses play. Someone who isn't signed in to that service there may only hear a short preview. Pandora, Qobuz and Amazon lists people made themselves have no player for other sites, so those are a link. `lib/music.ts` decides which links count, and only the tidied address is kept, inside the board too. The server looks up short links from phones, and what Bandcamp's player needs (`lib/server/music.ts`).
  In the menu's account box, on every page, they can pick the color of the site's highlights, or any color of their own. They see it everywhere, also on other people's pages, and nobody else does. The logo and the landing page stay Kageville's red, and the grades keep their own colors. `lib/accent.ts` keeps the words on it readable. It's kept inside the board, and its shades in the browser, so a page has them before it's drawn.
- `/u/<handle>`: someone's profile as other people see it. Names don't have to be unique, so everyone also has an ID like K7M2Q to give out, and it opens this too. The box for it on `/village` asks `/api/village/id` whose it is and then opens this directly, because a page that sends people on shows an empty one in between. Anyone can open it, unless it's private. This is also where you connect with them: one asks and the other says yes. After a no, or when someone ends it, only the one who did that can ask again. There's no way to send a message or a note with it, on purpose. `/me` lists the newest 4 people you're connected with, or up to 4 you picked (table `village_front`), who stay until you change it, `/village/yours` has all of them, and only you see that list. Its heading, Your Village, folds the list away, and that browser keeps it folded (`app/connect/use-fold.ts`). While it's folded, the heading says how many connections are pending. Someone who's private, blocked or not approved yet isn't in anyone's list until that's over. Neither is anyone under 18 (`VILLAGE_AGE` in `lib/age.ts`): they aren't in the Village, can't connect or be asked, and only they see their profile, with a parent they let in (see `/family`) and friends they added (see `/friends`). It ends by itself when they're old enough. Accounts from before the site asked have no birth month, and count as old enough. It's in the `connection` table (`lib/server/connections.ts`).
- `/family/<key>`: what a family link opens, so a parent can see the profile of someone under 18 (`lib/server/family.ts`, table `family`). Only the kid can start one, on `/me`, and nobody can ask for one. The link works once, for 24 hours. The first grown-up who opens it and presses the button uses it up, and gets 6 numbers on their screen and nothing else. The kid hears those from their parent, in person or on a call, and types them on `/me`. Only then does the parent see the profile, and the kid's name. So someone else who gets the link sees nothing, and the parent hears that it was used. The grown-up needs an account that says they're 18. Nothing on it can check that they really are the parent, so the site tells the kid to send it to nobody else. The kid sees "your mom" or what else they picked from a list, never the grown-up's own name, so no words from an adult reach them. Each kid can let in 4 people, and each parent can see 6 kids. Either one ends it, and only the kid can start again. It all stops at 18, and then the profile goes by its own switch. A connected parent also sees the names of the kid's friends, without their profiles, and can stop one.
- `/friends/<key>`: what a friend link opens, so two people under 18 can see each other's profile (`lib/server/friends.ts`, tables `friend_link` and `friend`). Someone makes one on `/me`, and can send the same link to several friends for 24 hours. Nobody can be found or asked any other way, also not by ID. Everyone who opens it gets 6 numbers of their own and nothing else, and the one who made it types them on `/me`. So a leaked link shows nothing. Both accounts have to say they're under 18, and that's checked every time a profile opens, so it ends when one turns 18. Nobody can change the birth date they gave, but a new account can lie about it, which is why the site says to add only people you know in real life. An account from before the age question that's younger than 13 needs a connected parent first. Either one can end it. When a parent stops it, a new link doesn't bring it back while that parent is connected, until they allow it.
- `/blocked`: only for the person in `OWNER_EMAIL`. Everyone they blocked or deleted, with the way back. Blocking and deleting are on someone's profile, under their name. Blocking signs them out everywhere, keeps them from signing in and hides their profile from everyone else, until they're unblocked. Deleting takes everything they had for good, and the Google, Apple, Facebook or email account they used can't sign up again unless the owner allows it. Someone with a new email address can, and that account is held when it looks like them (`lib/server/blocked.ts`): it's made in a browser they were signed in on, its address is the same mailbox (dots and plus signs), or it's made within a day of the block on the same network and kind of browser. A held account works, but nobody else sees it until the owner approves it on this page. Everyone else joins right away. What it goes by is kept as hashes, only for people who are blocked, and only they get a cookie for it. Throwaway email services can't be used for a new account. `npm run emails` refreshes the list of those, `data/throwaway-emails.json`, from [disposable-email-domains](https://github.com/disposable-email-domains/disposable-email-domains).
- `/village`: people who said they can be found. The ones whose rankings are closest to yours come first, each with the reason. Then there's a row of the shows the most people like, which lead to those people, and a box for the ID someone gave you. Liking a show means it's on their Mt. Rushmore or graded B or higher, and the higher it is, the higher they show up. Only people with all four on their Mt. Rushmore are here, to keep empty and spam profiles out. Only there when accounts are set up. Picking a name for the first time asks the question, and the switch is on `/me`, in `/settings`, on this page and in the menu's account box. It's the only choice about who sees someone: on, they're in the Village, and off, their profile is private (`seenBy` in `app/profile/switches.tsx`). People who chose "only with my link" before that was gone keep it until they press something.
- `/village/yours`: everyone you're connected with, with a search by name, three orders (newest, the most shows you both like, A to Z) and groups you make yourself, like Family (`lib/server/your-village.ts`, tables `village_group` and `village_group_member`). Someone can be in more than one. Only you see your groups, and nobody is told they're in one. Ending a connection takes each of you out of the other's groups.
- `/club`: every anime club someone runs or is in, the ones they run first: the show, the day to be done, how many people are in it and graded it and how many people want to join. That last number is also in the menu. A page of a club has a way to the other ones.
- `/club/new`: starting a club: a first show, any name that passes `lib/words.ts`, and how long everyone gets to watch. Clubs are private unless the one who starts or runs them makes them public (`app/club/public-boxes.tsx`): nothing on the site lists a private one, and nobody can look one up. A private club has no size to set. The server stops at `MOST_MEMBERS` in `lib/club.ts`, so a page can't get too big. A public one has a member limit, 20 until they change it.
- `/club/find`: public clubs, by the show or manga they're on right now or by their name. What else a show is called counts too, like "Shingeki no Kyojin" (`names` of `club_round`). Strangers can meet in a public club and read what each other writes, so it's only for people who said when they were born and are 18 or older (`isGrown` in `lib/age.ts`). Nobody else sees one, can ask to join one or can start one. A club with anyone else in it can't go public. Once a club has been public, nobody under 18 can join it anymore, also after it's private again.
- `/club/public/<id>`: one public club, to ask to join it. It says who runs it and how many people are in it, not who they are. The one who runs it says yes to each person. After a no, or after being taken out, someone can only ask again with an invite link.
- `/club/join/<invite>`: what the invite link opens. All it lets someone do is ask, and the one who runs the club says yes or no. A link works for a week, and taking someone out stops it. Without an account it doesn't say whose club it is, and it never says who else is in it.
- `/club/<id>`: a club, for the people in it: the show they're on and the day to be done. Everyone can write one take about it, up to 5,000 characters, once they've graded it, which goes through `lib/words.ts`. The others' grades and takes are only sent to someone who has graded the show too, also after the last day. There are no replies, messages or calls, and the one who runs the club can delete a take, and look before grading to do that. Voting on what's next is only there after the one who runs the club opens it. They pick. Under "Edit club" they can also rename it, move the last day, swap the show while nobody has written about it, and end the club, after which nothing in it changes. Anyone else can leave. The one who's been in the club the longest runs it, and the site calls them the Club Kage. The club's own grade is the average of everyone who has graded the show so far. A name opens a small window with what the club sees about them. It only adds their Mt. Rushmore and a link to their profile when that's open to anyone, so never for people under 18. The club's pick is also on everyone's `/watch`. Which episode someone is on never leaves their own account. Shows come from the catalog by number, never as words from a browser.
- `/club/<id>/grades`: what everyone graded the show. The server only sends the others' grades to someone who has graded it too.
- A show with more than one season asks which one the club watches, or every season (`app/club/season-boxes.tsx`). Each season has its own grade, as in the rankings. Every season is kept under the first one's id, which is the show's own entry there.
- `/club/<id>/history`: every show the club has watched, with its grades and takes.
- `/club/past/<id>`: a club that ended, or that someone left. It shows its shows with the grades and takes. After leaving, that's only their own. When the club ended with them in it, it's everyone's, for the shows they graded. They can delete it from their past clubs, with what they wrote in it.
- `/reports`: only for the person in `OWNER_EMAIL`. In a club, anyone can report what someone wrote, a person or the club itself, with a reason from a list (`lib/report.ts`, `app/club/report-button.tsx`), and a public club can be reported before joining it. The page shows what was written the way it was then. The owner can take it down, end a club, block the person, or be done with it, which deletes the report (`lib/server/reports.ts`, table `report`). The number of reports is on their name in the menu, and the owner gets an email without what's in it, up to 5 a day. The person who's reported isn't told.
- `/settings`: the account itself: the address someone signed in with, signing out, connecting Google or Apple as another way in, who can see them, what they're into and the color of the site. The menu's account box leads here. For the person in `OWNER_EMAIL`, `/reports` and `/blocked` are here too.
- `/privacy`: what the site keeps, who sees it, and how to have it deleted. It has to match what the code does, so change it, and its date, together with anything new that's saved, shown or sent somewhere. The address on it is `CONTACT_EMAIL` in `lib/site.ts`.
- `/anime?id=<AniList id>`: any other anime. Mark it as seen and grade it, put it on your watch list, or keep track of the episode you're on. A show's seasons share the page, with a tab for each, and an episode past the last one goes on in the next season: 26 of Kuroko's Basketball is season 2, episode 1. The latest news about it is here too.

`/show` and `/anime` also link to the show on Crunchyroll, Netflix, Hulu and Prime Video, from AniList's links (`lib/streaming.ts`). With a `TMDB_TOKEN`, only the services that have it in the visitor's country are there (`lib/home-services.ts`), also ones AniList misses, which open a search for the title. TMDB gets that from JustWatch, and both are credited at the bottom of `/privacy`. When there are none, the page says "No streaming services found. Set sail!" Nothing is there for what isn't out yet.

`data/tmdb-ids.json` says which film or season each anime is at TMDB, for these buttons and for `npm run seasons`. `npm run tmdb-ids` refreshes it. It's made from [Fribb/anime-lists](https://github.com/Fribb/anime-lists), and it's available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/), like the list it comes from.

The name someone picks and the reason under their all-time favorite are the only words of their own that others read. Neither can have slurs, sexual content, threats, or links and contact details in it: `problemIn` in `lib/words.ts` decides, in the form and again on the server. Swearing is fine. What was saved before stays.

What people save goes through `app/saved.ts`, and nothing else knows where it's kept.

Changes are saved in the browser, and in someone's account once they sign in. Pictures and facts come from [AniList](https://docs.anilist.co/), saved in `data/` so pages open right away. To refresh them, run `npm run covers`, then `npm run shows`, then `npm run catalog`. `npm run catalog -- rows` does only the rows by type. `npm run studios` saves the well-known studios. `npm run seasons` saves which anime are seasons of the same show, going by the list from `npm run tmdb-ids`. Search, "Show more", synopses, `/discover` and `/anime` ask AniList from the browser, so there's no key to set up. The names of episodes come from [Tenrai](https://api.tenrai.org/documentation), also without a key, or from AniList when Tenrai doesn't have them.

### The landing page

With accounts on, anyone who isn't signed in gets the landing page at `/`, with whatever they've picked so far, and their rankings at `/rankings`. For people who are signed in, `/` is their rankings. The landing page is always at `/welcome` too.

### News

The news comes from the RSS feeds listed in `lib/news/sources.ts`. To add or drop a site, change that list and restart. The server reads each feed at most once an hour, keeps only plain text, `https` links to that site and pictures from the folders in the list, and shows what it had before when a site is down. `lib/news/kind.ts` decides by the headline which stories stay: anything that isn't about something new to watch or read is left out. Announced anime comes from AniList, asked for every 6 hours. Pages about one anime show the stories about it and its franchise, from `/news/latest`. When there are none, there's no news section.

"More of it" at the end of a page has every series and film of the franchise, found by following AniList's links (`lib/franchise.ts`, `app/show/use-more.ts`). Specials and OVAs are only on the pages of what they're linked to.

### Accounts

Without a database, there's no sign-in and everything stays in the browser, starting from `data/anime_list.json`. To turn accounts on:

1. Copy `.env.example` to `.env.local` and fill in the first three lines. Never commit `.env.local`.
2. `npm run db:migrate`, which makes the tables. Run it again whenever `prisma/migrations` changes.
3. Restart `npm run dev`. On `localhost`, email links and codes are printed in the terminal, also with a finished build (`npm run build`, then `npx next start`), so nothing else is needed.

Profiles are for people who are 13 or older. Someone new is asked which month they were born right after their first sign-in, on `/me` (`lib/age.ts`). Until they answer, the server saves nothing for them: no name, no profile and no list, which stays in their browser. Someone new who's too young is signed out, and their account is deleted (`lib/server/born.ts`). The month is kept with the account (`born`), and no page or answer from the server has it. Someone whose account is from before the question is asked once too, and keeps it whatever they answer.

Each way to sign in shows up once its lines in `.env.local` are filled in. With `TESTERS` set, only those people and the owner can sign in. With accounts on, everyone starts with an empty board, except the person in `OWNER_EMAIL`, who starts with `data/anime_list.json`.

On `localhost`, the site only opens a Postgres database on the same computer, so trying things out never changes what's on the live site. Two copies that run different versions each need their own, because an older version can drop what a newer one saved.

`npm run db:migrate` changes the database in `.env.local`. Before a version goes live, the live database needs the same migrations: run it once with the live `DATABASE_URL` in front.

To look at the Village before there are real people, `npm run people:sample` adds a dozen made-up ones, and `npm run people:sample -- --remove` takes them out. `npm run villagers:sample -- K7M2Q 300` connects 300 made-up people to whoever has that ID, to try `/village/yours` with a full village, and `npm run villagers:sample -- --remove` takes those out. Both only work on a database on your own computer.

To put it on Cloudflare, use a copy of this folder without an `.env.local`, because the build would pack those values into the site. Run `HIDDEN=yes npm run cloudflare`, then `npx opennextjs-cloudflare deploy`. The live values go in with `npx wrangler secret bulk`. `HIDDEN=yes` tells search engines to stay away. Leave it out when they may find the site.

What's in the browser joins the account the first time someone signs in. After that, `app/account.ts` keeps the two the same, and changes from two devices are merged (`lib/saved-data.ts`). Signing out clears the browser. The `activity` table records what people grade and add, and when. The `taste` table has the rankings of everyone in the Village, by catalog id, to match people and find who likes a show. `lib/alike.ts` decides who's alike and why. Leaving the Village empties your part of it.

To change a ranking, edit `data/anime_list.json`. The build fails if a grade isn't on the scale, a show is listed twice, the total is off, or Mt. Rushmore isn't exactly four.

---

*If you don't know what a Kage is, this ain't for you.*
