/**
 * Two categories about the main character. They're picked by hand, one entry for each series or its best-known parts,
 * because AniList's tags miss most of them: Bleach isn't tagged with transforming, and Naruto isn't tagged with energy.
 * An upcoming one moves out of "Coming soon" by itself. `npm run catalog -- transforms energy` saves them with the site.
 */

/** The main character transforms. Any transformation counts. */
export const TRANSFORMS: Record<number, string> = {
  813: "Dragon Ball Z", 223: "Dragon Ball", 225: "Dragon Ball GT", 21175: "Dragon Ball Super", 170083: "Dragon Ball DAIMA",
  269: "Bleach", 116674: "Bleach: Thousand-Year Blood War", 20: "Naruto", 1735: "Naruto: Shippuden", 97938: "Boruto",
  16498: "Attack on Titan", 21: "One Piece", 101922: "Demon Slayer", 113415: "Jujutsu Kaisen", 11061: "Hunter x Hunter",
  392: "Yu Yu Hakusho", 6702: "Fairy Tail", 97940: "Black Clover", 9919: "Blue Exorcist", 3588: "Soul Eater",
  20789: "The Seven Deadly Sins", 96: "Mobile Fighter G Gundam", 2001: "Gurren Lagann", 1604: "Reborn!", 154: "Shaman King",
  119675: "Shaman King (2021)", 1482: "D.Gray-man", 21507: "Mob Psycho 100", 116006: "The God of High School",
  20605: "Tokyo Ghoul", 127230: "Chainsaw Man", 153288: "Kaiju No. 8", 171018: "Dan Da Dan", 98460: "Devilman Crybaby",
  20623: "Parasyte", 21311: "Bungo Stray Dogs", 20613: "Akame ga Kill!", 101280: "That Time I Got Reincarnated as a Slime",
  99263: "The Rising of the Shield Hero", 11617: "High School DxD", 114535: "To Your Eternity", 249: "Inuyasha",
  1818: "Claymore", 777: "Hellsing Ultimate", 7592: "Nura: Rise of the Yokai Clan", 21038: "Ushio and Tora", 9513: "Beelzebub",
  14513: "Magi", 114099: "Dragon Quest: The Adventure of Dai", 177709: "Sakamoto Days", 177474: "Tougen Anki",
  114085: "Kemono Jihen", 110354: "BNA", 108241: "Gleipnir", 179302: "Sanda", 202: "Wolf's Rain", 2993: "Rosario + Vampire",
  210: "Ranma ½", 178533: "Ranma ½ (2024)", 550: "Yu-Gi-Oh!", 481: "Yu-Gi-Oh! Duel Monsters", 1132: "Digimon Frontier",
  1816: "Sonic X", 20753: "Garo", 1336: "Guyver", 1264: "Ronin Warriors", 1254: "Saint Seiya", 1536: "Arms Alchemy",
  99424: "SSSS.Gridman", 18679: "Kill la Kill", 9756: "Madoka Magica", 530: "Sailor Moon", 603: "Pretty Cure",
  76: "Magical Girl Lyrical Nanoha", 20800: "Yuki Yuna is a Hero", 687: "Tokyo Mew Mew", 435: "Magic Knight Rayearth",
  1853: "Cutey Honey", 721: "Princess Tutu", 11751: "Symphogear", 8795: "Panty & Stocking", 431: "Howl's Moving Castle",
  177476: "Yaiba",
  // Not out yet, on December 23, 2026
  198966: "Dan Da Dan Season 3", 221347: "Dan Da Dan movie", 195200: "Demon Slayer: Infinity Castle Part 2",
  195201: "Demon Slayer: Infinity Castle Part 3", 204363: "Sakamoto Days Season 2", 171630: "The One Piece",
  215855: "One Piece Film: God Valley", 204429: "Chainsaw Man: Assassins", 209895: "Jujutsu Kaisen: Culling Game Part 2",
  204362: "Kaiju No. 8: Final", 217331: "Slime Season 4 Part 2", 199185: "Shield Hero Season 5", 165523: "Boruto Part 2",
  206812: "Dragon Ball Super: Galactic Patrol", 199337: "Yaiba Season 2",
};

/** The main character fights with energy: ki, chakra, nen, haki, cursed energy and the like. Attack on Titan doesn't. */
export const ENERGY: Record<number, string> = {
  813: "Dragon Ball Z", 223: "Dragon Ball", 225: "Dragon Ball GT", 21175: "Dragon Ball Super", 170083: "Dragon Ball DAIMA",
  269: "Bleach", 116674: "Bleach: Thousand-Year Blood War", 20: "Naruto", 1735: "Naruto: Shippuden", 97938: "Boruto",
  21: "One Piece", 113415: "Jujutsu Kaisen", 131573: "Jujutsu Kaisen 0", 11061: "Hunter x Hunter", 136: "Hunter x Hunter (1999)",
  392: "Yu Yu Hakusho", 6702: "Fairy Tail", 97940: "Black Clover", 9919: "Blue Exorcist", 3588: "Soul Eater",
  20789: "The Seven Deadly Sins", 96: "Mobile Fighter G Gundam", 2001: "Gurren Lagann", 1604: "Reborn!", 154: "Shaman King",
  119675: "Shaman King (2021)", 21507: "Mob Psycho 100", 116006: "The God of High School", 21459: "My Hero Academia",
  151807: "Solo Leveling", 128893: "Hell's Paradise", 115230: "Tower of God", 14719: "JoJo's Bizarre Adventure",
  130298: "The Eminence in Shadow", 101280: "That Time I Got Reincarnated as a Slime", 154587: "Frieren", 1818: "Claymore",
  7592: "Nura: Rise of the Yokai Clan", 9513: "Beelzebub", 14513: "Magi", 114099: "Dragon Quest: The Adventure of Dai",
  1254: "Saint Seiya", 967: "Fist of the North Star", 10033: "Toriko", 20729: "World Trigger", 21499: "Twin Star Exorcists",
  1559: "Kenichi", 174: "Tenjho Tenge", 876: "Street Fighter II V", 238: "Flame of Recca", 1606: "Kekkaishi",
  21840: "Hitori no Shita: The Outcast", 101972: "The Founder of Diabolism", 101024: "Radiant",
  // Not out yet, on December 23, 2026
  171952: "The Eminence in Shadow: Lost Echoes", 209939: "Frieren Season 3", 171630: "The One Piece",
  215855: "One Piece Film: God Valley", 209895: "Jujutsu Kaisen: Culling Game Part 2", 213846: "Solo Leveling: Beyond the System",
  211496: "Kagurabachi", 165523: "Boruto Part 2", 206812: "Dragon Ball Super: Galactic Patrol", 195350: "Eleceed",
  203448: "World Trigger: 1st Season", 220622: "Steel Ball Run", 217331: "Slime Season 4 Part 2", 221311: "My Hero Academia movie",
};
