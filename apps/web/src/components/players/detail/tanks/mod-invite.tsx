import { PuzzlePieceIcon } from "@phosphor-icons/react/dist/ssr";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import Link from "@/components/link";
import ROUTES from "@/constants/routes";
import { styles } from "@/lib/styles";

/**
 * The offer of the mod, where the vehicle record has something only the mod
 * can fill in: a line saying what is missing and the house button to the mods
 * page, on a hint of the brand tint so it reads as an offer rather than an
 * error. No hooks, so the server-rendered loadout panel and the client-side
 * marks chart draw the same box.
 */
export function ModInvite({ blurb, cta }: { blurb: string; cta: string }) {
  return (
    <div
      className={`flex flex-col items-start gap-3 rounded-lg ${styles.cardBorder} bg-fd-primary/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between`}
    >
      <p className={`${styles.mutedText} text-xs leading-relaxed`}>{blurb}</p>
      <Link
        href={ROUTES.MODS}
        className={`${buttonVariants({ variant: "primary", size: "sm" })} shrink-0`}
      >
        <PuzzlePieceIcon weight="fill" className="mr-1.5 size-3.5" />
        {cta}
      </Link>
    </div>
  );
}
