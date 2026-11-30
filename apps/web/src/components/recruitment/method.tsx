import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelTitle,
} from "@/components/panel";
import { numberFormat } from "@/lib/format";
import { getTranslation } from "@/lib/translations.server";
import {
  FIT_WEIGHT_ACTIVITY,
  FIT_WEIGHT_LANGUAGE,
  FIT_WEIGHT_LEVEL,
  RECRUITMENT_ACTIVE_BATTLES_30D,
} from "@unicum.gg/shared";

/**
 * What the fit measures, said in prose on both pages. The weights are read
 * from the constants the score is computed with, so the page cannot describe a
 * formula the server no longer runs. Also the part of the page a search engine
 * reads as its subject, which a table of tags is not.
 */
export async function RecruitmentMethod({
  locale,
  listed,
}: {
  locale: string;
  /** The page's own line about who is on its list. */
  listed: string;
}) {
  const { t } = await getTranslation("components/recruitment/method", locale);
  const pct = numberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const num = numberFormat(locale);
  return (
    <Panel>
      <PanelHeader>
        <PanelTitle>{t("title")}</PanelTitle>
      </PanelHeader>
      <PanelContent className="space-y-3 text-sm text-fd-muted-foreground">
        <p>
          {t("active", { battles: num.format(RECRUITMENT_ACTIVE_BATTLES_30D) })}
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("level", { weight: pct.format(FIT_WEIGHT_LEVEL) })}</li>
          <li>{t("activity", { weight: pct.format(FIT_WEIGHT_ACTIVITY) })}</li>
          <li>{t("language", { weight: pct.format(FIT_WEIGHT_LANGUAGE) })}</li>
        </ul>
        <p>{t("gate")}</p>
        <p>{listed}</p>
        <p>{t("freshness")}</p>
      </PanelContent>
    </Panel>
  );
}
