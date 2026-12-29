import type { Grade } from "../../../lib/rankings";

/** Made-up people, to show what a club is like. */
export interface Said { name: string; grade: Grade; take: string; isKage?: boolean }
export interface Sample { club: string; show: string; id: number; cover: string; /** The part of the cover to keep in sight. */ at?: string; said: Said[] }

const pic = (file: string) => `https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/${file}`;
const small = (url: string) => url.replace("/cover/large/", "/cover/medium/");
export const coverOf = ({ show, cover }: Pick<Sample, "show" | "cover">) => ({ label: show, cover: { large: small(cover), extraLarge: cover, color: null } });

export const DEATH_NOTE: Sample = {
  club: "The Night Owls", show: "Death Note", id: 1535, cover: pic("bx1535-kUgkcrfOrkUM.jpg"), at: "50% 100%",
  said: [
    { name: "Juno", grade: "S", take: "He eats a potato chip like it’s a boss fight. Perfect show.", isKage: true },
    { name: "Dre", grade: "C+", take: "First half, amazing. Second half, I was folding laundry." },
    { name: "Mika", grade: "A", take: "I switched sides four times and I’m still not sure." },
  ],
};
export const CLUBS: Sample[] = [
  DEATH_NOTE,
  { club: "Saturday Morning Crew", show: "Haikyu!!", id: 20464, cover: pic("bx20464-ooZUyBe4ptp9.png"), at: "50% 8%", said: [
    { name: "Theo", grade: "S+", take: "I don’t even like volleyball. I stood up and yelled.", isKage: true },
    { name: "Ada", grade: "A+", take: "Everyone on the other team is also my favorite." },
  ] },
  { club: "The Snack Squad", show: "One-Punch Man", id: 21087, cover: pic("bx21087-B5DHjqZ3kW4b.jpg"), said: [
    { name: "Remy", grade: "A-", take: "He missed the sale at the store. That’s the real villain.", isKage: true },
    { name: "Bo", grade: "B", take: "Funny, but give the bicycle guy his own show." },
  ] },
  { club: "The Couch Crew", show: "Frieren", id: 154587, cover: pic("bx154587-qQTzQnEJJ3oB.jpg"), at: "60% 78%", said: [
    { name: "Nia", grade: "S", take: "Came for the magic. Cried about a ring.", isKage: true },
    { name: "Sam", grade: "B+", take: "Slow. Then I noticed I’d watched nine in a row." },
  ] },
];
export const NEXT = [
  { show: "Cowboy Bebop", cover: pic("bx1-GCsPm7waJ4kS.png"), votes: 3 },
  { show: "Attack on Titan", cover: pic("bx16498-buvcRTBx4NSm.jpg"), votes: 1 },
];
