import { expect, it } from "vitest";
import { kindOf } from "./kind";

it.each([
  ["trailer", "Kagurabachi Anime Reveals Release Date, Trailer & Sojo’s Voice Actor"],
  ["trailer", "'One Piece Film: God Valley' Reveals Main Staff, Teaser Trailer for August 6 Opening"],
  ["film", "One Piece Film God Valley Opens in Japan on August 6, 2027"],
  ["film", "Solo Leveling: Beyond the System Announced as Feature Film"],
  ["film", "Dan Da Dan Announces Movie For 2028"],
  ["season", "JUJUTSU KAISEN Season 4 Anime Premieres in October 2027"],
  ["season", "'Tank Chair' Gets Second Season in 2027"],
  ["anime", "The Walking Dead Gets 2-Season Anime Adaptation Set In Tokyo"],
  ["anime", "Katekyo Hitman REBORN! New Anime Announced After Over 16 Years"],
  ["manga", "Naruto Shadow Rising Manga Reveals 2027 Release in Weekly Shonen Jump"],
  ["manga", "Bleach Spin-Off Novel \"DON'T BLEACH MY FIST\" Gets Manga Adaptation in Spring 2027"],
  ["manga", "Ryōichi Ikegami Launches New Manga"],
  [null, "BookWalker Expands Catalog with HERO'S INC. Titles"],
  [null, "Kadokawa Partners with Mantra for Manga AI Translation Tool"],
  [null, "Chainsaw Man Devil Crush Smartphone Game Reveals New Video, Summer 2027 Release"],
  [null, "Japan Box Office: The Apothecary Diaries: The Late Lady's Treasure Moves to No. 3 in 2nd Weekend"],
  [null, "Black Clover Season 2 Reveals Episode 13 (Finale) Preview, Confirms December 26 Broadcast Time Change"],
  [null, "Madoka Kashihara, Roku Tachibana's Monthly Trilemma Manga Ends"],
  [null, "'Boukyaku Battery 2nd Season' Announces Supporting Cast"],
  [null, "Naruto's New Manga Return Is Taking One of Jujutsu Kaisen's Best Sequel Ideas"],
  [null, "Naruto's New Live-Action Movie Needs to Avoid Dragon Ball's Biggest Mistake"],
  [null, "10 Best Crunchyroll Anime of Winter 2027, Ranked"],
])("%s: %s", (kind, headline) => expect(kindOf(headline)).toBe(kind));
