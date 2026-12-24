/** How someone looks to other people. */
export interface ProfileReply {
  name: string;
  handle: string;
  /** The ID they give out. */
  code: string;
  isPrivate: boolean;
  /** In the Village, where anyone can find them. */
  isListed: boolean;
}

export interface ProfileRequest {
  name?: string;
  isPrivate?: boolean;
  isListed?: boolean;
}
