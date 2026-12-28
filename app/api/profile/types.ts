/** How someone looks to other people. */
export interface ProfileReply {
  name: string;
  handle: string;
  /** The ID they give out. */
  code: string;
  isPrivate: boolean;
  /** In the Village, where anyone can find them. */
  isListed: boolean;
  /** A new account that looks like a blocked one. Only they see it, until the owner of the site says yes. */
  isHeld: boolean;
}

export interface ProfileRequest {
  name?: string;
  isPrivate?: boolean;
  isListed?: boolean;
}
