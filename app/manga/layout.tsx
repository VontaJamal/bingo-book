import "../fonts";
import "../board/board.css";
import type { ReactNode } from "react";
import { MangaSide } from "./manga-side";

export default function Layout({ children }: { children: ReactNode }) {
  return <MangaSide>{children}</MangaSide>;
}
