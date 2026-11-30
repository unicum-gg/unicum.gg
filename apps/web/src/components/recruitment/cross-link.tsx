import { HandshakeIcon, UserPlusIcon } from "@phosphor-icons/react/dist/ssr";
import { ArrowRight } from "lucide-react";
import Link from "@/components/link";
import { Panel } from "@/components/panel";
import { getTranslation } from "@/lib/translations.server";

/**
 * The line joining the two sides of a pairing: the clan finder points a clan
 * looking at it to the clanless board, and the other way round, since a reader
 * on either page is often on the wrong one (an officer reading the finder, a
 * player reading the board).
 */
export async function RecruitmentCrossLink({
  href,
  side,
  locale,
}: {
  href: string;
  /** Who the link is FOR: `clan` on the finder, `player` on the board. */
  side: "clan" | "player";
  locale: string;
}) {
  const { t } = await getTranslation("components/recruitment/cross-link", locale);
  const Icon = side === "clan" ? UserPlusIcon : HandshakeIcon;
  return (
    <Panel>
      <Link
        href={href}
        className="group flex items-center gap-3 px-4 py-4 transition-colors hover:bg-fd-secondary/40"
      >
        <Icon className="size-5 shrink-0 text-brand" />
        <span className="flex-1 text-sm">
          <span className="font-medium">{t(`${side}.title`)}</span>{" "}
          <span className="text-fd-muted-foreground">{t(`${side}.body`)}</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-fd-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </Link>
    </Panel>
  );
}
