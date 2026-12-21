import "../fonts";
import "../board/board.css";
import "./grade.css";
import type { Metadata } from "next";
import { SHOWS, START } from "../../lib/shows";
import { Grading } from "./grading";

export const metadata: Metadata = { title: "Grade what you picked", description: "One show at a time, one tap each." };

export default function Page() {
  return <Grading listed={SHOWS} start={START} />;
}
