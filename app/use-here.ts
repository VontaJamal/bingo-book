import { usePathname } from "next/navigation";

/** The address of this page. People with an account get /home at "/" (see next.config.ts), and it's made under its own name, so the menu would be drawn once for each. */
export function useHere(): string {
  const path = usePathname();
  return path === "/home" ? "/" : path;
}
