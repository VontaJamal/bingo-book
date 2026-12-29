import { useState } from "react";

const LONG = { letters: 420, lines: 7 };

/** What someone wrote. A long one starts short, so everyone else's is still in sight, and opens right there. */
export function Take({ name, text }: { name: string; text: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const isLong = text.length > LONG.letters || text.split("\n").length > LONG.lines;
  return (
    <>
      <blockquote data-short={(isLong && !isOpen) || undefined}>{text}</blockquote>
      {isLong && <button type="button" className="all more" aria-expanded={isOpen} aria-label={isOpen ? `Show less of what ${name} wrote` : `Read all of what ${name} wrote`} onClick={() => setIsOpen(!isOpen)}>{isOpen ? "Show less" : "Read it all"}</button>}
    </>
  );
}
