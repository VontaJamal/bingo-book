/** For a show that's on none of the services. It doesn't lead anywhere, so it's a label like "On Mt. Rushmore" and not a button. */
export function SetSail() {
  return (
    <p className="streams">
      <span className="set-sail">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M17 2c8 4 11 11 10 18H17zM14 7v13H5c5-3 8-7 9-13zM2 23h28l-5 7H7z" /></svg>
        Set sail to watch
      </span>
    </p>
  );
}
