"use client";

import { GradingRun } from "../../grade/grading";
import { useMangaCollection } from "../collection";

export const MangaGrading = () => <GradingRun collection={useMangaCollection()} />;
