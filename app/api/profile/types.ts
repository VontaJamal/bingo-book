/** How someone looks to other people. */
export interface ProfileReply {
  name: string;
  handle: string;
  isPrivate: boolean;
  /** On the People page, where anyone can find them. */
  isListed: boolean;
}

export interface ProfileRequest {
  name?: string;
  isPrivate?: boolean;
  isListed?: boolean;
}
