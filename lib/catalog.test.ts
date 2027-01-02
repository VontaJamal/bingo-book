import { afterEach, describe, expect, it, vi } from "vitest";
import { addPage, type Anime, CatalogBusyError, fetchAbout, fetchBlurbs, fetchComing, fetchDetails, fetchFavoriteStudios, fetchPage, fetchRecommendations, isHiddenWith, isPartOf, kindsOf, NOT, sharesTitle, isLaterSeason, shorten, toPlainText, toVariables, whenFree } from "./catalog";

const media = (id: number, english: string | null, romaji = "Romaji") => ({
  id,
  title: { english, romaji },
  coverImage: { large: `https://covers.test/${id}.jpg`, color: null },
  startDate: { year: 2020 },
  relations: { edges: [] },
});

const show = (id: number, title: string, isSequel = false): Anime => ({
  id, title, isSequel, cover: "", color: null, year: null,
});

const answer = (items: unknown[], hasNextPage = false) =>
  Response.json({ data: { Page: { pageInfo: { hasNextPage }, media: items } } });

const stubFetch = (response: Response) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

afterEach(() => vi.unstubAllGlobals());

describe("isLaterSeason", () => {
  it.each([
    "Attack on Titan Season 2",
    "Attack on Titan Final Season",
    "Haikyu!! 2nd Season",
    "Dr. Stone: New World Part 2",
    "Overlord II",
    "Mob Psycho 100 II",
    "KONOSUBA 2",
    "Date A Live V",
  ])("hides %s", (title) => expect(isLaterSeason(title)).toBe(true));

  it.each([
    "Attack on Titan",
    "Kaiju No. 8",
    "86",
    "Mob Psycho 100",
    "Castlevania: Nocturne",
    "Naruto: Shippuden",
    "Eyeshield 21",
    "Ranma 1/2",
  ])("keeps %s", (title) => expect(isLaterSeason(title)).toBe(false));
});

describe("toVariables", () => {
  it("asks for what's out in a category, by popularity", () => {
    expect(toVariables({ category: "mecha" }, 2)).toEqual({
      page: 2, perPage: 50, sort: ["POPULARITY_DESC"], format_in: ["TV", "TV_SHORT", "MOVIE", "OVA", "ONA"],
      status_not_in: ["NOT_YET_RELEASED", "CANCELLED"], genre_in: ["Mecha"],
    });
  });

  it("asks for a row with what the category and the row both ask for", () => {
    expect(toVariables({ category: "isekai", row: "reborn" }, 1)).toMatchObject({ tag_in: ["Isekai", "Reincarnation"], minimumTagRank: 60 });
    expect(toVariables({ category: "horror", row: "comedy" }, 1)).toMatchObject({ genre_in: ["Horror", "Comedy"] });
    expect(toVariables({ category: "horror", row: "vampires" }, 1)).toMatchObject({ genre_in: ["Horror"], tag_in: ["Vampire"] });
    expect(toVariables({ category: "mecha", row: "gundam" }, 1)).toMatchObject({ genre_in: ["Mecha"], search: "Gundam" });
  });

  // Anime that was just announced often has no format yet, and asking for formats leaves it out.
  it("finds everything in a search, out or not", () => {
    const variables = toVariables({ search: "ghost of tsushima" }, 1);
    expect(variables).not.toHaveProperty("format_in");
    expect(variables).not.toHaveProperty("status_not_in");
  });

  it("asks for a search, most popular first", () => {
    expect(toVariables({ search: "bleach" }, 1)).toMatchObject({
      search: "bleach", sort: ["POPULARITY_DESC"],
    });
  });
});

describe("several categories at once", () => {
  const tagged = (id: number, name: string, genres: string[], tags: [string, number][], popularity = 1) =>
    ({ ...media(id, name), genres, popularity, tags: tags.map(([name, rank]) => ({ name, rank })) });
  const askedFor = (fetch: ReturnType<typeof stubFetch>) => fetch.mock.calls.map(([, { body }]) => JSON.parse(String(body)).variables);

  it("asks for what's in all of them", () => {
    expect(toVariables({ all: ["comedy", "romance"] }, 1)).toMatchObject({ genre_in: ["Comedy", "Romance"] });
    expect(toVariables({ all: ["airing", "classics", "sports"] }, 1)).toMatchObject({ genre_in: ["Sports"], status: "RELEASING", startDate_lesser: 20000101 });
  });

  it("asks with the lowest rank of the tags, and only for what was picked by hand for both", () => {
    expect(toVariables({ all: ["isekai", "swords"] }, 1)).toMatchObject({ tag_in: ["Isekai", "Swordplay"], minimumTagRank: 69 });
    expect(toVariables({ all: ["shonen", "swords"] }, 1)).not.toHaveProperty("minimumTagRank");
    const { id_in } = toVariables({ all: ["energy", "transforms"] }, 1) as { id_in: number[] };
    expect(id_in).toContain(813);
    expect(id_in).not.toContain(16498);
  });

  it("keeps what belongs in each, so One Piece isn't about swords here either", async () => {
    stubFetch(answer([tagged(21, "ONE PIECE", ["Action"], [["Shounen", 90], ["Swordplay", 50]]), tagged(269, "Bleach", ["Action"], [["Shounen", 90], ["Swordplay", 90]])]));
    expect((await fetchPage({ all: ["shonen", "swords"] }, 2)).anime.map(({ title }) => title)).toEqual(["Bleach"]);
  });

  it("adds the ones too few voters put there, in order, on the first page", async () => {
    const answers = [
      answer([tagged(269, "Bleach", [], [["Shounen", 90], ["Swordplay", 90]], 5), tagged(1, "Other", [], [["Shounen", 90], ["Swordplay", 90]], 1)], true),
      answer([tagged(97940, "Black Clover", [], [["Shounen", 90], ["Swordplay", 40]], 3), tagged(19603, "Fate", [], [["Swordplay", 40]], 4)]),
    ];
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => answers.shift()!);
    vi.stubGlobal("fetch", fetch);
    const page = await fetchPage({ all: ["shonen", "swords"] }, 1);
    expect(page.anime.map(({ title }) => title)).toEqual(["Bleach", "Black Clover", "Other"]);
    expect(page.hasMore).toBe(true);
    expect(askedFor(fetch)[1].id_in).toContain(97940);
  });

  it("knows what's coming in all of them", async () => {
    const fetch = stubFetch(answer([tagged(1, "Both", ["Comedy"], [["Isekai", 80]]), tagged(2, "One", ["Comedy"], [["Isekai", 20]])]));
    expect((await fetchComing(["comedy", "isekai"], 1)).coming.map(({ anime }) => anime.title)).toEqual(["Both"]);
    expect(askedFor(fetch)[0]).toMatchObject({ genre_in: ["Comedy"], tag_in: ["Isekai"] });
  });
});

describe("transforming and energy", () => {
  const kinds = (id: number) => kindsOf({ id, genres: [], tags: [], startDate: { year: 2013 } });

  it("puts Dragon Ball Z in both, and Attack on Titan only in the first", () => {
    expect(kinds(813)).toEqual(expect.arrayContaining(["transforms", "energy"]));
    expect(kinds(16498)).toEqual(["transforms"]);
  });

  it("starts with Dragon Ball Z, next to Dragon Ball", () => {
    const loaded = addPage([], [show(269, "Bleach"), show(223, "Dragon Ball"), show(813, "Dragon Ball Z", true)], { category: "energy" });
    expect(loaded.map(({ id }) => id)).toEqual([813, 269, 223]);
  });
});

describe("Gundam", () => {
  const gundam = [show(80, "Mobile Suit Gundam"), show(85, "Mobile Suit Gundam Z", true), show(96, "Mobile Fighter G Gundam")];

  it("has every series in its row, G Gundam first", () => {
    expect(addPage([], gundam, { category: "mecha", row: "gundam" }).map(({ id }) => id)).toEqual([96, 80, 85]);
  });

  it("has G Gundam first in Mecha too", () => {
    expect(addPage([], gundam, { category: "mecha" }).map(({ id }) => id)).toEqual([96, 80]);
  });
});

describe("fetchPage", () => {
  it("uses the English title and falls back to the Japanese one", async () => {
    stubFetch(answer([media(1, "Bleach"), media(2, null, "Gintama")], true));
    const page = await fetchPage({ category: "popular" }, 1);
    expect(page.anime.map((a) => a.title)).toEqual(["Bleach", "Gintama"]);
    expect(page.hasMore).toBe(true);
  });

  it("keeps anime without a format, and leaves out music videos and specials", async () => {
    const formats = [null, "MUSIC", "SPECIAL", "MOVIE"];
    stubFetch(answer(formats.map((format, i) => ({ ...media(i + 1, format ?? "Announced"), format }))));
    expect((await fetchPage({ search: "a" }, 1)).anime.map(({ title }) => title)).toEqual(["Announced", "MOVIE"]);
  });

  it("knows a sequel by the anime that comes before it", async () => {
    const edge = (relationType: string, type: string) => ({ relationType, node: { type } });
    stubFetch(answer([
      { ...media(1, "Dr. STONE New World"), relations: { edges: [edge("PREQUEL", "ANIME")] } },
      { ...media(2, "Dr. STONE"), relations: { edges: [edge("SEQUEL", "ANIME"), edge("PREQUEL", "MANGA")] } },
    ]));
    const page = await fetchPage({ category: "popular" }, 1);
    expect(page.anime.map((a) => a.isSequel)).toEqual([true, false]);
  });

  it("says how long to wait when the catalog is busy", async () => {
    stubFetch(new Response(null, { status: 429, headers: { "Retry-After": "30" } }));
    const error = await fetchPage({ category: "popular" }, 1).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CatalogBusyError);
    expect((error as CatalogBusyError).retryAfterSeconds).toBe(30);
  });

  it("passes on the catalog's own error", async () => {
    stubFetch(Response.json({ data: null, errors: [{ message: "Bad query" }] }, { status: 400 }));
    await expect(fetchPage({ category: "popular" }, 1)).rejects.toThrow("Bad query");
  });
});

describe("addPage", () => {
  const category = { category: "popular" } as const;
  const titles = (list: Anime[]) => list.map((a) => a.title);

  it("hides a sequel once its show is loaded, whatever the page", () => {
    const first = addPage([], [show(1, "Tokyo Ghoul"), show(2, "HAIKYU!! TO THE TOP", true)], category);
    const both = addPage(first, [show(3, "HAIKYU!!"), show(4, "Tokyo Ghoul √A", true)], category);
    expect(titles(both)).toEqual(["Tokyo Ghoul", "HAIKYU!!"]);
  });

  it("keeps shows that only share a first word, and sequels with their own name", () => {
    const list = [show(1, "Monster"), show(2, "Monster Musume"), show(3, "Fate/Zero"), show(4, "Fate/stay night: Unlimited Blade Works", true)];
    expect(addPage([], list, category)).toEqual(list);
  });

  it("shows every season in a search, once", () => {
    const seasons = [show(1, "Overlord"), show(2, "Overlord II", true)];
    expect(addPage(seasons, seasons, { search: "overlord" })).toEqual(seasons);
    expect(titles(addPage([], seasons, category))).toEqual(["Overlord"]);
  });
});

describe("toPlainText", () => {
  it("keeps the story and drops the markup, credit and notes", () => {
    const text = 'One.<br><br>\n<i>Two</i> &amp; &quot;three&quot;.<br><br>(Source: Somewhere)<br><br><b>Note:</b> Aired early.';
    expect(toPlainText(text)).toBe('One.\n\nTwo & "three".');
  });

  it.each([
    ["the murderer of his fianc&eacute;.", "the murderer of his fiancé."],
    ["Don&rsquo;t &mdash; it&#039;s caf&#xE9;&hellip;&nbsp;ok", "Don’t — it's café… ok"],
    ["He is &lt;i&gt;here&lt;/i&gt;.", "He is here."],
    ["The end.\n\n[Written by MAL Rewrite]", "The end."],
    ["The end. (Source: Funimation, edited)\nMore about the release.", "The end."],
    ["The end.\nSource: Someone", "The end."],
    ["The end.<br><br>*This includes the following special episodes:<br><br>- The Rescue! (Episode 336)<br>- The Team (Episode 492)", "The end."],
    ["This includes the following: a cat.", "This includes the following: a cat."],
    ["Read __this__ at [their site](https://example.com/a).", "Read this at their site."],
    ["He wins. ~!Then he loses.!~", "He wins."],
    ["\u200bOne evil.  (Aired\ttwice.) \nTwo.", "One evil. (Aired twice.)\nTwo."],
    ["The source: a well (note its depth) & more", "The source: a well (note its depth) & more"],
  ])("cleans up %j", (messy, clean) => expect(toPlainText(messy)).toBe(clean));
});

describe("shorten", () => {
  it("leaves a short text alone, on one line", () => expect(shorten("One.\n\nTwo.")).toBe("One. Two."));
  it("stops after a sentence", () => expect(shorten("A boy finds a sword. He runs away with it.", 30)).toBe("A boy finds a sword."));
  it("stops after a word when no sentence ends in time", () => expect(shorten("No. A boy finds a sword, and runs away.", 26)).toBe("No. A boy finds a sword…"));
});

describe("fetchBlurbs", () => {
  it("asks for all of them at once and keeps the story short", async () => {
    const fetch = stubFetch(Response.json({ data: { Page: { media: [
      { id: 1, startDate: { year: 2002 }, format: "TV", genres: ["Action"], description: "A <i>boy</i> runs.<br>(Source: Someone)" },
      { id: 2, startDate: { year: null }, format: null, genres: [], description: null },
    ] } } }));
    const found = await fetchBlurbs([1, 2]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(found.get(1)).toEqual({ year: 2002, format: "TV series", genres: ["Action"], text: "A boy runs." });
    expect(found.get(2)).toEqual({ year: null, format: null, genres: [], text: null });
  });
});

describe("fetchDetails", () => {
  const entry = (id: number, year: number | null, format = "TV", type = "ANIME") => ({
    ...media(id, `Show ${id}`), type, format, startDate: { year },
  });
  const edge = (relationType: string, node: unknown) => ({ relationType, node });

  it("gives a page its facts, with the related anime oldest first", async () => {
    stubFetch(Response.json({ data: { Media: {
      ...entry(1, 2007),
      coverImage: { large: "large.jpg", extraLarge: "extra.jpg", color: null },
      episodes: 500,
      genres: ["Action"],
      bannerImage: null,
      studios: { nodes: [{ name: "Pierrot" }] },
      description: "He&#039;s back.<br>(Source: Someone)",
      relations: { edges: [
        edge("SEQUEL", entry(4, null)),
        edge("SIDE_STORY", entry(3, 2011, "MOVIE")),
        edge("PREQUEL", entry(2, 2002)),
        edge("PREQUEL", entry(2, 2002)),
        edge("CHARACTER", entry(5, 2000)),
        edge("ADAPTATION", entry(6, 1999, "MANGA", "MANGA")),
      ] },
    } } }));

    const { anime, coverLarge, facts, synopsis } = await fetchDetails(1);
    expect(anime).toMatchObject({ id: 1, title: "Show 1", isSequel: true });
    expect(coverLarge).toBe("extra.jpg");
    expect(facts).toMatchObject({ year: 2007, episodes: 500, format: "TV series", studio: "Pierrot" });
    expect(facts.related.map(({ id, format }) => [id, format])).toEqual([[2, "TV series"], [3, "Movie"], [4, "TV series"]]);
    expect(synopsis).toBe("He's back.");
  });
});

describe("fetchAbout", () => {
  const answer = (status: string) => stubFetch(Response.json({ data: { Media: {
    status, description: "An elf outlives her friends.<br>",
    externalLinks: [{ site: "Netflix", url: "https://www.netflix.com/title/1", notes: null, isDisabled: false }],
  } } }));

  it("says what a show is about and where to watch it", async () => {
    answer("FINISHED");
    expect(await fetchAbout(1)).toEqual({
      synopsis: "An elf outlives her friends.",
      streams: [{ service: "Netflix", href: "https://www.netflix.com/title/1" }],
    });
  });

  it("doesn't say where to watch what isn't out yet", async () => {
    answer("NOT_YET_RELEASED");
    expect((await fetchAbout(1)).streams).toBeNull();
  });
});

describe("whenFree", () => {
  it("asks again once the catalog is free", async () => {
    vi.useFakeTimers();
    const request = vi.fn().mockRejectedValueOnce(new CatalogBusyError(30)).mockResolvedValue("here");
    const answered = whenFree(request, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(29_000);
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(answered).resolves.toBe("here");
    vi.useRealTimers();
  });

  it("passes on any other error", async () => {
    await expect(whenFree(() => Promise.reject(new Error("Not Found.")), new AbortController().signal)).rejects.toThrow("Not Found.");
  });
});

describe("fetchRecommendations", () => {
  it("keeps the anime that are out, of every page, with their votes, by the show they go with", async () => {
    const node = (id: number, type = "ANIME", isAdult = false, status = "FINISHED") => {
      const { relations: _, ...rest } = media(id, `Show ${id}`);
      return { rating: id * 10, mediaRecommendation: { ...rest, type, isAdult, status, popularity: 900, genres: ["Action"], tags: [{ name: "Shounen", rank: 80 }] } };
    };
    stubFetch(Response.json({ data: { Page: { media: [
      { id: 1, popularity: null, genres: null, tags: null, page1: { nodes: [node(5), node(6, "MANGA"), node(7, "ANIME", true), node(9, "ANIME", false, "NOT_YET_RELEASED"), { rating: 1, mediaRecommendation: null }] }, page2: { nodes: [node(8)] } },
    ] } } }));
    const found = await fetchRecommendations([1], 2);
    const fans = found.get(1);
    expect(fans?.matches.map(({ anime, votes }) => [anime.id, votes])).toEqual([[5, 50], [8, 80]]);
    expect(fans?.matches[0]).toMatchObject({ popularity: 900, traits: new Map([["Shounen", 0.8], ["Action", 1]]) });
    expect(fans).toMatchObject({ popularity: 0, traits: new Map() });
  });
});

it("knows when what isn't out yet will be, without a format too", async () => {
  const dates = (year: number | null, month: number | null) => ({ startDate: { year, month, day: null }, season: null, seasonYear: null });
  stubFetch(answer([{ ...media(1, "Kagurabachi"), format: "TV", ...dates(2027, 4) }, { ...media(2, "Evangelion"), format: null, ...dates(null, null) }, { ...media(3, "A song"), format: "MUSIC", ...dates(2027, 1) }], true));
  const { coming, hasMore } = await fetchComing(["popular"], 1);
  expect(coming.map(({ anime, release }) => [anime.title, release.year, release.month])).toEqual([["Kagurabachi", 2027, 4], ["Evangelion", null, null]]);
  expect(hasMore).toBe(true);
});

it("asks for what's coming in a category the way it asks for the rest of it", async () => {
  const fetch = stubFetch(answer([]));
  await fetchComing(["isekai"], 2);
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1].body)).variables).toEqual({ page: 2, tag_in: ["Isekai"], minimumTagRank: 69, id_not_in: NOT.isekai });
});

it("keeps animation studios with two covers and nothing for adults", async () => {
  const studio = (name: string, covers: number, isAdult = false, isAnimationStudio = true) => ({
    name, isAnimationStudio, media: { nodes: Array.from({ length: covers }, (_, i) => ({ isAdult, coverImage: { large: `${name}${i}` } })) },
  });
  stubFetch(Response.json({ data: { Page: { pageInfo: { hasNextPage: true }, studios: [studio("A", 2), studio("B", 1), studio("C", 2, true), studio("D", 2, false, false)] } } }));
  expect(await fetchFavoriteStudios(2)).toEqual({ studios: [{ name: "A", covers: ["A0", "A1"] }], hasMore: true });
});

it("keeps new seasons among the shows that are airing", () => {
  const season = show(2, "Dr. STONE Season 4", true);
  expect(addPage([], [season], { category: "airing" })).toEqual([season]);
  expect(addPage([], [season], { category: "popular" })).toEqual([]);
});

describe("isPartOf", () => {
  const monster = { label: "Monster", related: [] };
  const hunter = { label: "Hunter x Hunter", related: [136] };

  it("finds seasons, films and remakes of a show", () => {
    expect(isPartOf(show(136, "Hunter x Hunter (1999)"), hunter)).toBe(true);
    expect(isPartOf(show(9, "Hunter x Hunter: The Last Mission", true), hunter)).toBe(true);
    expect(isPartOf(show(11, "My Hero Academia: Two Heroes"), { label: "My Hero Academia", related: [] })).toBe(true);
    expect(isPartOf(show(10, "HUNTER×HUNTER Season 2"), { label: "Hunter×Hunter", related: [] })).toBe(true);
  });

  it("leaves another show alone, even when it's linked or the title starts the same", () => {
    expect(isPartOf(show(121, "Fullmetal Alchemist"), { label: "Fullmetal Alchemist: Brotherhood", related: [121] })).toBe(false);
    expect(isPartOf(show(3, "Monster Musume"), monster)).toBe(false);
    expect(sharesTitle(show(3, "Monster Musume"), monster)).toBe(true);
    expect(sharesTitle(show(5, "Super Dragon Ball Heroes"), { label: "Dragon Ball" })).toBe(true);
    expect(sharesTitle(show(4, "Mob Psycho 100"), monster)).toBe(false);
    expect(sharesTitle(show(6, "HUNTER×HUNTER Pilot"), { label: "Hunter x Hunter" })).toBe(true);
    expect(sharesTitle(show(7, "Ushio and Tora 2 (TV)"), { label: "Ushio & Tora" })).toBe(true);
  });
});

describe("isHiddenWith", () => {
  it.each([
    ["Black Clover Season 2", "Black Clover"],
    ["Black Clover", "Black Clover Season 2"],
    ["Black Clover: Sword of the Wizard King", "Black Clover Season 2"],
    ["Attack on Titan", "Attack on Titan: The Final Season Part 2"],
    ["Mob Psycho 100", "Mob Psycho 100 II"],
  ])("%s goes with %s", (title, hidden) => expect(isHiddenWith(show(1, title), show(2, hidden))).toBe(true));

  it.each([
    ["Monster Musume", "Monster"],
    ["Black Butler", "Black Clover"],
    ["Season 2", "Black Clover Season 2"],
  ])("%s doesn't go with %s", (title, hidden) => expect(isHiddenWith(show(1, title), show(2, hidden))).toBe(false));
});

describe("kindsOf", () => {
  const startDate = { year: 1998 };

  it("finds every category an anime is in", () => {
    expect(kindsOf({ id: 1, genres: ["Action", "Sci-Fi"], tags: [{ name: "Shounen", rank: 80 }], startDate })).toEqual(["shonen", "action", "sci-fi", "classics"]);
  });

  it("skips a tag few people agree with", () => {
    expect(kindsOf({ id: 1, genres: [], tags: [{ name: "Isekai", rank: 60 }], startDate: { year: null } })).toEqual([]);
  });

  it("counts a show as swords when it's about them, and the ones added by hand", () => {
    const swords = (id: number, rank: number) => kindsOf({ id, genres: [], tags: [{ name: "Swordplay", rank }], startDate: { year: null } }).includes("swords");
    expect(swords(269, 96)).toBe(true); // Bleach
    expect(swords(21, 70)).toBe(false); // One Piece
    expect(swords(97940, 70)).toBe(true); // Black Clover
    expect(swords(160389, 90)).toBe(false); // Tales of Wedding Rings
  });
});

describe("a studio's anime", () => {
  it("needs the whole name, and leaves out manga", async () => {
    const node = (id: number, type = "ANIME") => ({ ...media(id, `Show ${id}`), type, isAdult: false, genres: ["Horror"], tags: [] });
    const answers = [
      Response.json({ data: { Page: { studios: [{ id: 5, name: "bones film", isAnimationStudio: true }, { id: 4, name: "bones", isAnimationStudio: true }] } } }),
      Response.json({ data: { Studio: { media: { pageInfo: { hasNextPage: true }, nodes: [node(1), node(2, "MANGA")] } } } }),
    ];
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => answers.shift());
    vi.stubGlobal("fetch", fetch);
    const page = await fetchPage({ studio: "Bones" }, 1);
    expect(page).toMatchObject({ hasMore: true, anime: [{ id: 1, kinds: ["horror"] }] });
    expect(JSON.parse(String(fetch.mock.calls[1]?.[1].body)).variables).toEqual({ id: 4, page: 1 });
  });
});
