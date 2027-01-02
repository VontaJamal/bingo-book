"use client";

import "./site-footer.css";
import Link from "next/link";
import { CONTACT_EMAIL, FOOTER_LINE, HAS_ACCOUNTS, MOTTO, SITE_NAME } from "../lib/site";
import { useAccount } from "./account";
import { Brand } from "./brand";
import { usePages } from "./site-nav";
import { useHere } from "./use-here";

/** The bottom of every page, except where grading takes up the whole screen. */
export function SiteFooter() {
  const here = useHere();
  const { isMember } = useAccount();
  const { links, isManga, home } = usePages();
  if (here === "/grade" || here === "/manga/grade") return null;

  return (
    <footer className="site-footer">
      <div className="columns">
        <div className="pitch-line">
          <Brand {...home} />
          <p className="motto">{MOTTO.map((line) => <span key={line}>{line} </span>)}</p>
          <p className="what">{FOOTER_LINE}</p>
        </div>
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore">Explore</h2>
          <ul>{links.map(({ href, name, says, className }) => <li key={name} className={className}><Link href={href}><span>{says}</span></Link></li>)}</ul>
        </nav>
        <nav aria-labelledby="footer-site">
          <h2 id="footer-site">{SITE_NAME}</h2>
          <ul>
            {HAS_ACCOUNTS && <li>{isMember ? <Link href="/me"><span>Your profile</span></Link> : <Link href="/sign-in"><span>Sign in</span></Link>}</li>}
            <li><Link href="/privacy"><span>Privacy</span></Link></li>
            <li><a href={`mailto:${CONTACT_EMAIL}`}><span>Contact</span></a></li>
          </ul>
        </nav>
        <section aria-labelledby="footer-more">
          <h2 id="footer-more">Also from us</h2>
          <a className="animedoro" href="https://animedoro.app" target="_blank" rel="noopener">
            <img src="/animedoro.svg" alt="" width="72" height="72" loading="lazy" />
            <span><strong>Animedoro</strong> A focus timer for anime fans<span className="sr-only"> (opens in a new tab)</span></span>
          </a>
        </section>
      </div>
      <div className="base">
        <p>© 2027 {SITE_NAME}</p>
        <p>Covers and {isManga ? "manga" : "show"} details from <a href="https://anilist.co" target="_blank" rel="noopener noreferrer">AniList<span className="sr-only"> (opens in a new tab)</span></a></p>
      </div>
    </footer>
  );
}
