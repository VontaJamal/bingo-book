/** How someone looks to other people. */
export interface ProfileReply {
  name: string;
  handle: string;
  isPrivate: boolean;
}

export interface ProfileRequest {
  name?: string;
  isPrivate?: boolean;
}
