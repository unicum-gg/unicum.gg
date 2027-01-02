import { languageToCountryCode } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import Image from "next/image";

/**
 * One language in a board's language picker: its flag, its name and how many
 * rows the board holds in it. Shared by the player and clan pickers, which
 * drew it twice byte for byte.
 */
export function LanguageOptionLabel({
  code,
  region,
  name,
  count,
}: {
  code: string;
  region: Region;
  name: string;
  /** Already formatted in the reader's locale. */
  count: string;
}) {
  const flag = languageToCountryCode(code, region);
  return (
    <span className="flex items-center gap-2">
      {flag && (
        <Image
          src={`/flags/s/${flag}.svg`}
          alt=""
          width={16}
          height={12}
          className="h-3 w-auto"
        />
      )}
      <span>{name}</span>
      <span className="text-fd-muted-foreground/70 tabular-nums">{count}</span>
    </span>
  );
}
