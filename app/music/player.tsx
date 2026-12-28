import "./music.css";
import { readMusic } from "../../lib/music";

/** Spotify's or Apple Music's own player. It only starts when someone presses play. */
export function Player({ url }: { url: string }) {
  const music = readMusic(url);
  if (!music) return null;
  return <iframe className="player" title={`${music.from} player`} src={music.player} height={music.height} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />;
}
