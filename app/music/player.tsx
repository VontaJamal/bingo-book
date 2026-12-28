import "./music.css";
import { readMusic } from "../../lib/music";

/** The music service's own player, or a link when it has none. It only starts when someone presses play. */
export function Player({ url }: { url: string }) {
  const music = readMusic(url);
  if (!music) return null;
  const { from, player, height } = music;
  if (!player) return <a className="go" href={music.url} target="_blank" rel="noopener noreferrer nofollow ugc">Listen on {from}</a>;
  return (
    <iframe
      className="player"
      data-video={height === "video" || undefined}
      title={`${from} player`}
      src={player}
      height={height === "video" ? undefined : height}
      loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    />
  );
}
