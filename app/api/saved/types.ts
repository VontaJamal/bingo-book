import type { ProfileReply } from "../profile/types";
import type { Board } from "../../../lib/board";
import type { Saved } from "../../../lib/saved-data";

export interface AccountReply {
  user: { id: string; name: string; email: string };
  isOwner: boolean;
  profile: ProfileReply | null;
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
