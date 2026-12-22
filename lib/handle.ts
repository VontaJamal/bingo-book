/** A name as the end of an address: "Mika Sato" => "mika-sato". Each try after the first adds a random number. */
export function toHandle(name: string, tries = 0): string {
  const plain = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30)
    .replace(/-$/, "");
  const base = plain || "fan";
  return tries === 0 && plain ? base : `${base}-${Math.floor(1000 + Math.random() * 9000)}`;
}
