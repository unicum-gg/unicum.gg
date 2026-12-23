import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { Crest, CrestKind } from "@/components/entity/badges/crest";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";

/**
 * The free way to help, for the readers who already pay Discord: Nitro
 * includes two server boosts, and most of them sit unused.
 *
 * Aimed at Nitro on purpose and said plainly: a boost bought for us pays
 * Discord, not the site, so a reader about to spend money is pointed back at
 * the support above it rather than at a boost. What a boost gives is the
 * profile crest (`discord_boosters`, kept by the member identity pass) and,
 * at three, a server tag every member can wear.
 */
/**
 * What the server tag looks like beside a name in Discord: the server's icon
 * and four letters on a chip. Rounded, unlike the rest of the site, because
 * it is a picture of Discord's own chip and should be recognised as one. The
 * letters are a placeholder until the tag is chosen in Discord.
 */
function ServerTag() {
  return (
    <span className="mt-0.5 inline-flex h-5 shrink-0 items-center gap-1 rounded-[5px] bg-[#5865f2]/20 px-1.5 text-[11px] font-semibold leading-none text-[#c9cdfb]">
      {/* eslint-disable-next-line @next/next/no-img-element -- a 12px icon, nothing to optimise */}
      <img src="/icon.svg" alt="" width={12} height={12} className="size-3" />
      UNI
    </span>
  );
}

export async function DiscordBoostPanel({ locale }: { locale: string }) {
  const { t } = await getTranslation("components/support/discord-boost", locale);
  return (
    <Panel>
      <PanelHeader className="space-y-1">
        <PanelTitle>{t("title")}</PanelTitle>
        <p className="text-sm text-fd-muted-foreground">{t("intro")}</p>
      </PanelHeader>
      <PanelContent className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <ul className="space-y-3">
          <li className="flex items-start gap-3">
            <Crest kind={CrestKind.Booster} size={20} className="mt-0.5" />
            <p className={styles.mutedDescription}>
              {t("crest", { name: APP.NAME })} {t("crest-link")}
            </p>
          </li>
          <li className="flex items-start gap-3">
            <ServerTag />
            <p className={styles.mutedDescription}>{t("tag", { name: APP.NAME })}</p>
          </li>
          <li>
            <p className="text-xs text-fd-muted-foreground">{t("note", { name: APP.NAME })}</p>
          </li>
        </ul>
        <div className="flex flex-col gap-2 md:items-stretch">
          <a
            href={APP.EXTERNAL.DISCORD}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "primary" }), "justify-center")}
          >
            {t("open-discord")}
          </a>
          <a
            href={`/api/link/discord?return=${encodeURIComponent(ROUTES.SUPPORT)}`}
            className={cn(buttonVariants({ variant: "secondary" }), "justify-center")}
          >
            {t("link-discord")}
          </a>
        </div>
      </PanelContent>
    </Panel>
  );
}
