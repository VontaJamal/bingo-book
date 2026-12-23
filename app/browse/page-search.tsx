import type { ComponentProps } from "react";
import { Glass } from "../search/glass";

/**
 * The search box of a page that has its own. The menu leaves its search out there, and
 * "/" comes here instead: app/search/search-button.tsx and globals.css look for the attribute.
 */
export const PageSearch = ({ label = "Search", placeholder = "Naruto, Bleach, Haikyu…", ...props }: ComponentProps<"input"> & { label?: string }) => (
  <label className="flex-[0_1_360px] text-lg font-bold max-sm:flex-[1_1_100%]">
    {label}
    <span className="page-search relative mt-1 block text-page-dark">
      <input
        {...props}
        data-page-search
        type="search"
        placeholder={placeholder}
        aria-keyshortcuts="/ Control+K Meta+K"
        className="block h-[50px] w-full bg-white pr-4 pl-12 text-xl"
      />
      <Glass />
      <kbd aria-hidden="true">/</kbd>
    </span>
  </label>
);
