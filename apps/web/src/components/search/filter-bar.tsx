"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SegmentedControl } from "@/components/segmented-control";
import { type ServedRegion } from "@unicum.gg/wargaming";
import {
  SEARCHABLE_REGIONS,
  SearchType,
  searchTypesFor,
} from "@/components/search/sources";
import { useTranslation } from "@/hooks/use-translation";

export function FilterBar({
  region,
  onRegionChange,
  searchType,
  onSearchTypeChange,
}: {
  region: ServedRegion;
  onRegionChange: (r: ServedRegion) => void;
  searchType: SearchType;
  onSearchTypeChange: (t: SearchType) => void;
}) {
  const { t } = useTranslation("components/search");
  const { t: tOwn } = useTranslation("components/search/filter-bar");
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-fd-border px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        <span className="text-fd-muted-foreground">{tOwn("region")}</span>
        <SegmentedControl
          compact
          active={region}
          onSelect={onRegionChange}
          segments={SEARCHABLE_REGIONS.map((r) => ({
            id: r,
            label: r.toUpperCase(),
          }))}
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-fd-muted-foreground">{tOwn("show")}</span>
        <Select
          value={searchType}
          onValueChange={(v) => onSearchTypeChange(v as SearchType)}
        >
          <SelectTrigger size="sm" aria-label={t("type")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {searchTypesFor(region).map((option) => (
              <SelectItem key={option} value={option}>
                {t(`types.${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
