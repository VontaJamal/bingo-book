import { PirateShip } from "./pirate-ship";

/** For a show that's on none of the services. It doesn't lead anywhere, so it doesn't look like a button. */
export function SetSail() {
  return (
    <p className="streams set-sail">
      <span>No streaming services found. <strong>Set sail!</strong></span>
      <PirateShip />
    </p>
  );
}
