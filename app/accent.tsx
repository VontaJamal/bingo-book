"use client";

import { type CSSProperties, useEffect, useId } from "react";
import { ACCENTS, BRAND, shadesOf } from "../lib/accent";
import { EMPTY, setAccent } from "../lib/board";
import { readSaved, save, subscribe, useSaved } from "./saved";

/** The shades of the color that's picked, for lib/first-look.ts, so the next page has them before it's drawn. */
const KEY = "shades";

function paint() {
  const { accent } = readSaved().board ?? {};
  const { style } = document.documentElement;
  for (const [name, shade] of Object.entries(shadesOf(accent ?? BRAND))) {
    if (accent) style.setProperty(name, shade);
    else style.removeProperty(name);
  }
  try {
    if (accent) localStorage.setItem(KEY, JSON.stringify(shadesOf(accent)));
    else localStorage.removeItem(KEY);
  } catch {
    // The next page shows the red until this has run again.
  }
}

/** Shows the site in the color someone picked, on every page. */
export function AccentLook() {
  useEffect(() => {
    paint();
    return subscribe(paint);
  }, []);
  return null;
}

const shadeStyle = (color: string) => {
  const { "--accent": shade, "--on-accent": on } = shadesOf(color);
  return { "--shade": shade, "--on-shade": on } as CSSProperties;
};

/** Picks the color. The page behind it changes right away. */
export function AccentPicker() {
  // The menu and the profile editor can both be on the page, and each is a group of its own.
  const group = useId();
  const picked = useSaved().board?.accent ?? BRAND;
  const ready = ACCENTS.find(({ color }) => color === picked);
  const pick = (color: string) => save({ board: setAccent(readSaved().board ?? EMPTY, color === BRAND ? null : color) });

  return (
    <fieldset className="accents">
      <legend>Your color: {ready?.name ?? "your own"}</legend>
      {ACCENTS.map(({ name, color }) => (
        <label key={color} style={shadeStyle(color)}>
          <input type="radio" name={group} aria-label={name} checked={color === picked} onChange={() => pick(color)} />
        </label>
      ))}
      <label className="own" data-picked={!ready || undefined} style={ready ? undefined : shadeStyle(picked)}>
        <input type="color" aria-label="Your own color" value={picked} onChange={(event) => pick(event.target.value)} />
      </label>
    </fieldset>
  );
}
