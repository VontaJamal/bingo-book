/** The Going Merry sits behind the moving wake and bow spray. */
export function PirateShip() {
  return (
    <svg viewBox="0 0 240 154" width="240" height="154" aria-hidden="true">
      <image href="/going-merry.webp" x="20" y="3" width="192" height="134" />

      <g className="wake">
        <path fill="#1262bb" d="M2 135l37-5-16-10q18 2 37 12l25 3 30-5 24 1 20-7 26-15-5 11 21-10-10 12 35-6-26 15 38-2-42 13-67 7-83-3 20-4z" />
        <path fill="#21c9ef" d="M6 134l45 1-20-9q34 13 77 10l-12 5q54-8 77-21l-6 10 38-15-18 16 36-5-31 11-52 4 11-4-59 9-56-8 34 1z" />
      </g>
      <g className="foam">
        <path fill="#e8fcff" d="M9 133l28-3-13-9q18 0 37 12l27 2-37 1-13-7 7 4zm54 6 43-6-11 5 38-4-19 6 3-4-29 6 8-5zm58-4q39-11 46-27l-1 11 25-19-13 20 30-10-17 14 39-8-49 16 11-13-29 14 9-12-21 12 5-6zm18 8 31-8 22 1-23 2zm-82 1 24 2-11 2zm119-2 48-10-17 7z" />
      </g>
      <g className="spray" fill="#e8fcff">
        <path d="M171 113q-1-12 9-15zm17-3q4-9 17-10zm8 5q7-6 17-5zM42 125q-11-12-22-10z" />
        <circle cx="191" cy="94" r="2.6" />
        <circle cx="216" cy="105" r="1.8" />
        <circle cx="33" cy="111" r="2" />
      </g>
    </svg>
  );
}
