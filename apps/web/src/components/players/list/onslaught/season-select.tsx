"use client";

import { useRouter } from "@/hooks/use-router";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ROUTES from "@/constants/routes";
import type { Region } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";
import { seasonName } from "@/components/game-name";

export type OnslaughtSeasonRef = {
  key: string;
  label: string;
  /** The ordinal the client keys its season names by; null for a year archive. */
  ordinal: string | null;
  available: boolean;
  eventId: string | null;
};

/**
 * Season picker for the Onslaught board header. Lists the game's full season
 * history: the seasons we hold are selectable, the rest render disabled (which
 * is the point — it shows the board knows every season, not just the ones we
 * captured). Navigates to `?season=<id>` (or the clean path for the newest
 * available season), so the whole page re-renders on the chosen season.
 */
export function OnslaughtSeasonSelect({
  seasons,
  current,
  region,
  path,
}: {
  seasons: OnslaughtSeasonRef[];
  current: string | null;
  region: Region;
  /** The board the picker navigates within: the player board unless another
   * one (the clan board) reads the same seasons. */
  path?: string;
}) {
  const { t: tSeasons } = useTranslation("game/onslaught-seasons");
  const router = useRouter();
  if (seasons.length === 0) return null;

  const latest = seasons.find((s) => s.available)?.eventId ?? null;
  const onChange = (eventId: string) => {
    const base = path ?? ROUTES.PLAYERS_ONSLAUGHT(region);
    router.push(
      eventId === latest
        ? base
        : `${base}?season=${encodeURIComponent(eventId)}`,
    );
  };

  return (
    <Select value={current ?? latest ?? undefined} onValueChange={onChange}>
      <SelectTrigger
        size="sm"
        className="w-56 rounded-md bg-transparent py-0 text-xs data-[size=sm]:h-7 dark:bg-transparent"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {seasons.map((s) => (
          <SelectItem
            key={s.key}
            value={s.eventId ?? s.key}
            disabled={!s.available}
          >
            {seasonName(s.ordinal, s.label, tSeasons) ?? s.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
