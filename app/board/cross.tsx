interface Props {
  /** What it takes off, and where from, for people who can't see where it is. */
  label: string;
  /** Shown next to it where there's room. */
  says?: string;
  onClick: (isByKey: boolean) => void;
}

/** The cross in the corner of a cover that takes it off. It goes next to the link, never in it. */
export const TakeOff = ({ label, says, onClick }: Props) => (
  // A click from the keyboard has no count.
  <button type="button" className="off" aria-label={label} onClick={(event) => onClick(event.detail === 0)}>
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="4"><path d="M2 2l14 14M16 2L2 16" /></svg>
    {says && <span>{says}</span>}
  </button>
);
