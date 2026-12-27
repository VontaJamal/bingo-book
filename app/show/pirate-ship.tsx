import { useId } from "react";
import "./pirate-ship.css";

function Rigging() {
  return (
    <g stroke="#160f17" strokeWidth="6">
      <path stroke="#f8e6b9" fill="none" d="M29 264 104 126 276 49 612 71 310 126 272 54 131 88 58 288M193 331 294 80 385 307M277 48 521 246" />
      <path fill="#aa5823" d="m95 126 17-1 11 174H86ZM267 8l15-2 42 342-55 4Z" />
      <path fill="#f5ab40" d="m475 281 151-233 15 10-132 243Z" />
      <circle cx="633" cy="54" r="12" fill="#ffcf58" />
      {/* The three corners of the jib stay tied to the stays and bowsprit. */}
      <path className="jib" fill="#f02724" stroke="#fff1c9" d="M384 156 Q500 136 607 73 Q557 129 513 197 Q467 181 432 258Z" />
      <path fill="#9e0d1e" stroke="none" d="m428 193 127-86-89 78 44-20-70 76Z" />
      <g className="mizzen">
        <path fill="#f32423" stroke="#fff0cf" d="M40 146 Q101 150 183 185 L151 260 Q106 219 29 248 Q80 199 40 146Z" />
        <path fill="#fff0cf" stroke="none" d="M66 152 Q96 197 58 239 L85 236 Q120 190 93 158ZM119 164 Q146 202 109 238 L134 248 Q173 203 145 173Z" />
      </g>
      <path stroke="#ffd265" strokeWidth="9" d="m38 143 141 37" />
      <path className="pennant" fill="#f52621" stroke="#ffe5ad" d="M276 11 C227 34 209 -6 159 29 S84 27 21 74 L100 60 19 108 C90 65 127 112 176 68 S231 57 280 46Z" />
      <circle cx="274" cy="12" r="10" fill="#ffd348" />
      <path fill="#ffaa26" stroke="#fff1ce" d="M239 66 Q274 34 323 57 L313 87 259 93Z" />
      <path fill="#743017" d="M250 68 Q282 56 319 62 L311 82 265 92Z" />
      <path stroke="#ffdd76" d="m272 66 4 18m16-21 3 18" />
    </g>
  );
}

function MainSail() {
  return (
    <>
      <path d="M122 85 433 125" stroke="#36170e" strokeWidth="20" />
      <path d="M122 81 433 121" stroke="#ffcb61" strokeWidth="10" />
      <path className="canvas" fill="#0d0e20" stroke="#fff1d8" strokeWidth="6" d="M135 90 Q260 96 421 126 Q489 186 446 261 Q331 247 120 297 Q201 166 135 90Z" />
      <g className="insignia" fill="#fff1d8">
        <path fill="#323656" d="m149 99 79 25-31 1 26 44-40-44 8 40ZM148 282l80-68-28 42 44-5ZM377 135l36 7 30 58-33-38 1 25Z" />
        <path stroke="#fff1d8" strokeWidth="20" d="M225 198 379 238M247 251 389 197" />
        <path d="M236 205a14 14 0 1 1 4-16 14 14 0 1 1-4 16Zm136 22a14 14 0 1 1-4 16 14 14 0 1 1 4-16Zm-112 16a14 14 0 1 1-3-15 14 14 0 1 1 3 15Zm119-44a14 14 0 1 1-5-14 14 14 0 1 1 5 14Z" />
        <g transform="rotate(6 305 167)" stroke="#100f19" strokeWidth="7">
          <path d="M271 173v27q36 47 77 0v-28Z" />
          <path strokeWidth="5" d="M272 198q36 19 74 0m-56-10 5 32m14-30v32m17-32-4 30" />
          <path d="M246 161c0-67 121-69 124-3 2 44-45 31-58 29-25 5-65 14-66-26Z" />
          <g fill="#100f19" stroke="none">
            <ellipse cx="281" cy="159" rx="19" ry="17" />
            <ellipse cx="338" cy="159" rx="19" ry="17" />
            <path d="m309 162-9 15 9-2 9 2Z" />
          </g>
        </g>
      </g>
    </>
  );
}

function Hull() {
  return (
    <g stroke="#210e19" strokeWidth="7" strokeLinejoin="round">
      <path fill="#883625" stroke="#fff2ce" d="M13 307 90 261 123 301 120 333 320 307 341 277 552 213 Q497 362 408 442 L68 442Z" />
      <path fill="#471826" d="M34 346 111 334 82 424H64ZM74 432 Q333 360 482 304 L406 432Z" />
      <path fill="#c25633" stroke="none" d="M106 354 320 317 489 259 451 311 119 397Z" />
      <path fill="none" d="M59 395Q271 361 486 292M87 425Q338 373 458 320" />
      {/* Stern windows and gunports */}
      <path fill="#ffd75b" d="M8 305 99 263 98 326 11 351Z" />
      <path fill="none" strokeWidth="5" d="m34 295-1 48m32-63-1 56M11 322l86-29" />
      <path stroke="#ffed9c" strokeWidth="8" d="m15 299 81-38" />
      <path fill="none" stroke="#ffbd36" strokeWidth="12" d="M15 351 100 326 106 347 314 310 335 280 497 232M327 314 503 261" />
      <path fill="#4f2524" stroke="#ffbd36" d="m98 322 207-42 8 26-207 37Z" />
      <path fill="none" stroke="#ffda65" d="m139 315 5 21m40-30 4 21m40-30 4 21m38-29 5 21" />
      {[155, 217, 279].map((x, i) => (
        <g key={x} transform={`translate(${x} ${366 - i * 11})`}>
          <path fill="#1c1016" stroke="#ffba3b" d="M-12-13 25-21 23 15-14 23Z" />
          <circle cx="-5" cy="-3" r="13" fill="#100f16" stroke="#be8b78" />
        </g>
      ))}
      <path fill="#f5a61c" d="M384 436 Q418 382 435 341 C341 312 426 235 455 284 Q424 276 425 298 C443 334 488 270 468 244 L496 248 Q554 143 580 191 C613 243 537 260 545 218 Q577 221 565 198 Q546 184 520 264 Q497 338 384 436Z" />
      <path fill="#ffef82" stroke="none" d="M403 308 Q410 266 449 282 Q411 278 431 309 Q462 324 503 240 L541 202 Q515 248 508 274 Q473 335 449 355 L456 327Z" />
    </g>
  );
}

function Wake() {
  const waterline = useId();

  return (
    <>
      <path fill="#1056a5" d="M4 451Q72 449 110 435T247 431Q351 449 491 419T696 434L789 441Q446 539 4 451Z" />
      {/* Each crest moves one wavelength toward the stern before the strip repeats. */}
      <clipPath id={waterline}>
        <path d="M5 451 Q128 363 312 385 L630 385 Q731 405 791 442 Q362 517 5 451Z" />
      </clipPath>
      <g clipPath={`url(#${waterline})`}>
        <g className="foam">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${i * 240} 0)`}>
              <path fill="#0d95de" d="M0 434Q47 448 96 426T192 421Q218 429 241 434V484H0Z" />
              <path fill="#36cff3" d="M0 450Q55 454 114 427Q155 409 196 432L172 431Q206 446 241 450V464Q186 477 118 462T0 464Z" />
              <path fill="#eefeff" d="M66 438Q104 428 124 415Q157 395 194 423Q173 416 157 421L174 426Q144 422 122 431Q99 438 66 438Z" />
            </g>
          ))}
        </g>
      </g>
      <g className="breaker">
        <path fill="#22bdec" d="M344 458Q477 440 522 396Q579 341 636 395Q602 381 589 403Q576 425 727 432Q683 463 533 469L578 454Z" />
        <path fill="#f1feff" d="M394 446Q487 440 526 388Q553 353 580 365Q605 351 625 375Q651 372 662 397Q625 377 608 401Q578 393 569 417Q574 433 699 433Q645 451 545 433Q509 427 473 443L497 431Q459 448 394 446Z" />
        <path fill="#8deaff" d="M511 425Q536 388 583 384Q555 391 557 410Q544 403 511 425Z" />
      </g>
      <g className="spray" fill="#f1feff">
        <circle cx="591" cy="372" r="9" />
        <circle cx="636" cy="398" r="6" />
        <path d="M600 383Q605 353 624 358Q643 367 600 383Z" />
      </g>
      <g className="spindrift" fill="#bff6ff">
        <circle cx="624" cy="396" r="8" />
        <circle cx="660" cy="410" r="5" />
      </g>
      <path className="streaks" fill="#cbf8ff" d="M119 458Q183 449 229 461L181 464ZM331 472Q402 462 492 466L405 474ZM568 454Q624 441 689 449L630 455Z" />
    </>
  );
}

export function PirateShip() {
  return (
    <svg className="galleon" viewBox="0 0 800 514" width="240" height="154" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <path className="swell" fill="#146cb5" d="M24 450Q67 440 81 420T131 410Q180 444 285 425T562 414Q631 428 680 407Q715 389 750 430L782 443Q466 492 24 450Z" />
      {/* The moving keel disappears behind the foreground water. */}
      <g clipPath="inset(0 0 12% 0)">
        <g className="vessel">
          <g transform="translate(74 36)">
            <Rigging />
            <MainSail />
            <Hull />
          </g>
        </g>
      </g>
      <Wake />
    </svg>
  );
}
