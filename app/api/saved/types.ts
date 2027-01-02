import type { ProfileReply } from "../profile/types";
import type { Board } from "../../../lib/board";
import type { Saved } from "../../../lib/saved-data";

export interface AccountReply {
  user: { id: string; name: string; email: string };
  isOwner: boolean;
  /** For the owner of the site: how many new accounts wait for a yes. */
  waiting: number;
  /** For the owner of the site: how many reports there are to look at. */
  reports: number;
  profile: ProfileReply | null;
  /** Too young for the Village. Their month never leaves the server. */
  isTeen: boolean;
  /** How many people want to connect and wait for an answer. */
  asks: number;
  /** How many people want to join the clubs they run. */
  clubAsks: number;
  saved: Saved;
  /** 0 until the first save. */
  version: number;
  /** The board the owner starts with, until they've saved one. */
  start?: Board;
}

export interface SaveRequest {
  saved: Saved;
  /** The version this was made from. */
  version: number;
}
