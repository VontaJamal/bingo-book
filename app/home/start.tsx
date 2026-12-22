import catalog from "../../data/catalog.json";
import type { SavedCategory } from "../../lib/catalog";
import { forLanding } from "../../lib/landing";
import { SHOWS, START } from "../../lib/shows";
import { HAS_ACCOUNTS } from "../../lib/site";
import { BoardPage } from "../board/board";
import { Home } from "./home";

const landing = forLanding(catalog as unknown as Record<string, SavedCategory>);

/** The main address, made once for visitors and once for people with an account. next.config.ts picks one by the cookie. */
export const Start = ({ isVisitor }: { isVisitor: boolean }) =>
  HAS_ACCOUNTS ? <Home listed={SHOWS} start={START} landing={landing} isVisitor={isVisitor} /> : <BoardPage listed={SHOWS} start={START} />;
