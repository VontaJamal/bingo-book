"use client";

import type { ReactNode } from "react";
import { SideContext } from "../side";

/** Everything in here is about manga. */
export const MangaSide = ({ children }: { children: ReactNode }) => <SideContext value="manga">{children}</SideContext>;
