import type { Tie } from "../../../lib/connection";

export interface ConnectRequest {
  handle: string;
  /** False says no, takes back a question, or ends a connection. */
  isOn: boolean;
}

export interface ConnectReply {
  tie: Tie;
}
