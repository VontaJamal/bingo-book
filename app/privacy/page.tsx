import "../fonts";
import "../board/board.css";
import "./privacy.css";
import type { Metadata } from "next";
import Link from "next/link";
import { VILLAGE_AGE, YOUNGEST } from "../../lib/age";
import { CONTACT_EMAIL, SITE_NAME } from "../../lib/site";
import { SiteNav } from "../site-nav";

export const metadata: Metadata = { title: "Privacy", description: `What ${SITE_NAME} keeps about you, who can see it, and how to have it deleted.` };

const Write = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

/**
 * This has to say what the site really does. When something new is saved, shown to others or sent to another service,
 * it goes in here too, with a new date.
 */
export default function Page() {
  return (
    <div className="manga">
      <SiteNav />
      <main className="privacy">
        <h1>Privacy</h1>
        <p>{SITE_NAME} keeps what it needs to save your rankings and show your profile. There are no ads, and we don’t sell your data.</p>
        <p className="changed">Last changed <time dateTime="2027-01-02">January 2, 2027</time></p>

        <section aria-labelledby="keep">
          <h2 id="keep">What we keep</h2>
          <p><strong>Without a profile,</strong> your rankings and lists stay in your browser. The Village uses your rankings to find people who like the same anime, but we don’t save them.</p>
          <p><strong>With a profile,</strong> we save:</p>
          <ul>
            <li><strong>How you sign in.</strong> Your email address. If you use Google, Apple, Discord, Twitch or Facebook, also the name they give us and their ID for you, and from all but Apple a link to your picture, which we never show. You don’t have a password here, and we never see the one you use with them.</li>
            <li><strong>When you were born,</strong> the full date. We ask once, right after you first sign in. Until you answer, all we save is how and when you signed in. It tells us you’re old enough, and keeps people under {VILLAGE_AGE} out of the Village, Connect and public clubs.</li>
            <li><strong>What you put in.</strong> The name you pick, your favorite and why, your Mt. Rushmore, grades, watch list and episodes, the shows you’ve seen or hidden, your music and your color. Also whether you’re into anime, manga or both, your four favorites ever, and your manga: a Mt. Rushmore, grades, what you’ve read, and your reading list with the chapter you’re on.</li>
            <li><strong>Who you connect with.</strong> Who asked, when, and whether you’re connected, or that one of you said no. Also the groups you put them in and what you call those, which only you see.</li>
            <li><strong>Your anime and manga clubs.</strong> What they’re called, whether they’re public and how many people fit, who’s in them, who asked to join, what you watch or read together, your votes for what’s next and what you write about a show or manga.</li>
            <li><strong>What you report</strong> in a club, until we’ve looked at it: what’s wrong, what was written, who wrote it and that you reported it.</li>
            <li><strong>Your family link,</strong> if you make or open one. Who made it, who opened it, when, and whether that’s their mom, dad, stepparent or guardian.</li>
            <li><strong>Your friends, if you’re under {VILLAGE_AGE}.</strong> Who you added with a friend link, when, and whether a parent said no to one.</li>
            <li><strong>What you did and when,</strong> like grading a show or starting one.</li>
            <li><strong>Each sign-in.</strong> The internet address and the kind of browser it came from, to keep you signed in and to keep blocked people out.</li>
          </ul>
        </section>

        <section aria-labelledby="see">
          <h2 id="see">Who can see it</h2>
          <ul>
            <li><strong>People with your ID or link</strong> can see your name, favorite, Mt. Rushmore, grades, watch list, music and what you did lately.</li>
            <li><strong>Everyone online</strong> can find that page if you join the Village, and search engines can list it. When you leave, your page is private.</li>
            <li><strong>If you’re under {VILLAGE_AGE},</strong> only you can see your page, with a parent or guardian you let in and the friends you added. You aren’t in the Village, and nobody can ask to connect with you. Apart from them, only people in a club you joined see your name. This ends by itself on your {VILLAGE_AGE}th birthday, or the month after it if we only know the month.</li>
            <li><strong>A parent or guardian</strong> can only see that page after you send them a family link and type in the numbers on their screen. They see what’s on it and the names of your friends here, and can say no to a friend. They can’t change your page or write to you. We take their word that they’re your parent, so only send it to yours. Either of you can end it at any time, and it stops when you’re {VILLAGE_AGE}.</li>
            <li><strong>A friend under {VILLAGE_AGE}</strong> sees your page, and you see theirs, after they open a link you sent and you type in the numbers on their screen. Nobody can find you to ask. We go by the birth date they gave us and can’t check it, so only add people you know in real life. If one of you has a parent connected here, that parent sees both of your names. Either of you can end it at any time, and it stops when one of you is {VILLAGE_AGE}.</li>
            <li><strong>Someone you ask to connect with</strong> sees your name and your Mt. Rushmore. Once they say yes, you’re both in each other’s list. Nobody else can see your list.</li>
            <li><strong>People in a club with you</strong> see your name, what you graded the club’s shows or manga, your votes and what you write about them. Whoever runs a club sees your name when you ask to join, and people with that club’s invite link see its name and who runs it once they sign in. <strong>If a club is public,</strong> anyone with a profile who’s {VILLAGE_AGE} or older can find it and see its name, what it’s on, how many people are in it and who runs it. Nobody else can see that you’re in a club. When a club ends, the people in it can still look back at what they saw there. Once you leave a club, nobody in it sees what you wrote.</li>
            <li><strong>Whoever runs {SITE_NAME}</strong> sees what you report and that it was you, also from a private club. The person you report isn’t told.</li>
            <li><strong>Only you</strong> can see your page if you turn off “Show me in the Village”, on your profile, in your settings or in your account menu.</li>
          </ul>
          <p>Your profile never shows your email address, when you were born, the episode or chapter you’re on, the shows you’ve hidden or anything about manga.</p>
        </section>

        <section aria-labelledby="others">
          <h2 id="others">Other companies involved</h2>
          <p>These run parts of the site for us:</p>
          <ul>
            <li><strong>Cloudflare</strong> runs the site and counts visits, without cookies. Its logs have the pages you open, your internet address and your browser, for up to 7 days. It also tells us which country you’re in, so we can show the services that have a show there. We don’t save that.</li>
            <li><strong>Neon</strong> stores the profiles, in the United States.</li>
            <li><strong>Resend</strong> sends the sign-in emails, and keeps a copy for up to 30 days.</li>
            <li><strong>Google, Apple, Discord, Twitch and Facebook</strong> tell us it’s you, if you sign in with them. We use what they send for your profile here and nothing else.</li>
          </ul>
          <p>Your browser also gets some things straight from others, who then see your internet address:</p>
          <ul>
            <li><strong>AniList and Tenrai.</strong> Covers and searches come from AniList, and the names of episodes from Tenrai, so they see what you look up.</li>
            <li><strong>Music services,</strong> like Spotify or YouTube, on a profile with a player. The player loads before you press play, and the service may use its own cookies.</li>
          </ul>
          <p>Nobody else gets your data from us, unless the law says we have to hand it over.</p>
        </section>

        <section aria-labelledby="browser">
          <h2 id="browser">What’s in your browser</h2>
          <ul>
            <li><strong>Your rankings and lists,</strong> so pages open right away. Signing out clears them.</li>
            <li><strong>A cookie that keeps you signed in.</strong> It runs out after 60 days without a visit. Others last a few minutes while you sign in.</li>
            <li><strong>The last email address</strong> you asked for a sign-in link with, so the link works in one click, and the club invite you came from.</li>
            <li><strong>How many days were left</strong> when you last looked at each of your clubs, so the countdown can show what changed.</li>
            <li><strong>Whether you keep Your Village folded</strong> on your own page.</li>
            <li><strong>That you’re too young for a profile,</strong> for a day, if that’s what your answer says.</li>
            <li><strong>A mark on a browser that a blocked person used,</strong> for up to a year, if a new profile is made there.</li>
          </ul>
        </section>

        <section aria-labelledby="delete">
          <h2 id="delete">Getting it deleted</h2>
          <p>We keep your data for as long as you have a profile. To delete it, write to <Write /> from the address you sign in with. Within 30 days we delete your profile, your email address and everything you saved.</p>
          <p>You can also write to ask what we have about you, or to fix something.</p>
          <p>If we block someone, we keep the name they used and scrambled copies of their email address, their ID from Google, Apple, Discord, Twitch or Facebook and their sign-ins until we unblock them, also after their profile is deleted. That’s how we keep them from coming back. We also keep a scrambled copy of their internet address and kind of browser, and use it for one day.</p>
        </section>

        <section aria-labelledby="age">
          <h2 id="age">You need to be {YOUNGEST} for a profile</h2>
          <p>We ask when you were born right after you first sign in. If you’re younger, we don’t save your answer, and we delete the account that signing in made, with your email address and name. You can still rank anime here <Link href="/rankings">without a profile</Link>.</p>
          <p>If you’re younger and had a profile before we started asking, you keep it, with the same limits as everyone under {VILLAGE_AGE}. We save your answer then, because the limits depend on it.</p>
          <p>If you picked the wrong date, write to <Write /> from the address you sign in with, and we’ll ask you again.</p>
          <p>If someone younger than {YOUNGEST} has a profile, a parent can write to <Write /> and we’ll delete it.</p>
        </section>

        <section aria-labelledby="safe">
          <h2 id="safe">Keeping it safe</h2>
          <p>Everything between you and the site is encrypted. Sign-in codes are stored scrambled and stop working after 10 minutes. The keys that they give us when you sign in with Google, Apple, Discord, Twitch or Facebook are stored encrypted.</p>
        </section>

        <section aria-labelledby="changes">
          <h2 id="changes">Changes and questions</h2>
          <p>When this page changes, the date at the top does too. If we want to use your data in a new way, we’ll tell you on the site first.</p>
          <p>Questions? Write to <Write />.</p>
        </section>

        {/* JustWatch has to be named for its data, and TMDB asks for its logo and this sentence, word for word. */}
        <section aria-labelledby="credits" className="credits">
          <h2 id="credits">Credits</h2>
          <p>Where a show is streaming comes from JustWatch, through TMDB.</p>
          <p><img src="/tmdb.svg" alt="TMDB" width="93" height="40" /> This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        </section>
      </main>
    </div>
  );
}
