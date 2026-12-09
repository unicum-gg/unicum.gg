import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import { styles } from "@/lib/styles";
import APP from "@/constants/app";

/**
 * The chrome every screen of the in-game account link wears.
 *
 * The site rules a page rather than framing it: two uprights down the whole
 * height and crossbars that run the full width and pass straight through
 * them. Both devices are the site's own (`border-x`, `screen-line-before`,
 * `diagonal-pattern`), so this is the same grid the footer draws, pulled in
 * to the width of the window the game opens: 32px to each upright instead of
 * the `max-w-7xl` a browser has room for.
 *
 * Everything lives inside the uprights, the mark included. The window is
 * 1006 by 820 and nothing scrolls, so each screen is one measure of text and
 * one action, and the frame is what makes two of them look like one product.
 */
export function ConnectFrame({ children }: { children: ReactNode }) {
  return (
    <div className={`mx-8 flex flex-1 flex-col ${styles.borderX}`}>
      <header className="screen-line-after flex h-14 flex-none items-center gap-2.5 px-7">
        <BrandMark />
        <span className="font-bold tracking-tight text-fd-foreground">
          {APP.NAME}
        </span>
        <span className="ml-auto text-[0.8125rem] text-fd-muted-foreground">
          Account link
        </span>
      </header>

      <main className="flex flex-1 items-center justify-center px-7 py-10">
        <div className="w-full max-w-[40rem]">{children}</div>
      </main>

      {/* The band the site closes a page with. Decoration, and the only thing
          on either screen that is: it says the page ends here, in a window
          with no scrollbar to say it instead. */}
      <div
        aria-hidden
        className="screen-line-before diagonal-pattern h-8 w-full flex-none"
      />
    </div>
  );
}
