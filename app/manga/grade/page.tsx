import "../../grade/grade.css";
import type { Metadata } from "next";
import { MangaGrading } from "./grading";

export const metadata: Metadata = { title: "Grade the manga you’ve read" };

export default function Page() {
  return <MangaGrading />;
}
