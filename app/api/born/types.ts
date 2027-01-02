/** The month from 1 to 12, the day and the year, as they were picked. */
export interface BornRequest {
  month: string;
  day: string;
  year: string;
}

/** False for someone new who's too young. Their account is gone, and they're signed out. */
export interface BornReply {
  isIn: boolean;
}
