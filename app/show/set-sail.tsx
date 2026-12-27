import { PirateShip } from "./pirate-ship";

/** For a show that's on none of the services. It doesn't lead anywhere, so it doesn't look like a button. */
export function SetSail() {
  return (
    <p className="streams set-sail">
      <span>Set sail to watch</span>
      <PirateShip />
    </p>
  );
}
