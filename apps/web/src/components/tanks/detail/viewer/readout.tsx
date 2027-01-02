"use client";

import { useTranslation } from "@/hooks/use-translation";
import type { Impact } from "@/services/tank-viewer/armour";
import { ink, readableOn } from "@/services/tank-viewer/armour/colours";

/** How one layer reads, given what the shot made of it. */
function line(
  layer: Impact["layers"][number],
  t: ReturnType<typeof useTranslation>["t"],
) {
  if (layer.optic) return t("line.optic");
  if (layer.module) return t("outcome.module");
  if (layer.thickness === null) return t("outcome.unknown");
  const at = t("line.at", {
    thickness: layer.thickness,
    angle: layer.angle.toFixed(0),
  });
  if (!layer.step) return at;
  if (layer.step.opening) return t("line.opening");
  if (layer.step.ricochet) return `${at} · ${t("line.glances-off")}`;
  const extra = layer.step.overmatch ? ` · ${t("line.overmatched")}` : "";
  return `${at}${extra} → ${Math.round(layer.step.effective)} mm`;
}

/** How far from the cursor the panel sits, so it never hides what it describes. */
const GAP = 16;

/** Room the panel needs before it will still fit on the side it prefers. */
const NEEDS = { width: 280, height: 220 };

/**
 * What the readout is saying, and where on the picture to say it.
 *
 * Named because the render loop holds the last one it published: the value is
 * recomputed every time the pointer or the picture moves, and handing React a
 * fresh object that says the same thing re-renders the whole viewer for nothing.
 */
export type Reading = {
  impact: Impact;
  /** Where the cursor is on the picture, in the units the panel is placed in. */
  at: { x: number; y: number };
  size: { width: number; height: number };
};

/**
 * What a shell would do where the cursor is pointing.
 *
 * **It follows the cursor rather than sitting in a corner.** The reading is
 * about one plate, and a panel parked away from that plate makes the reader
 * carry a number across the picture and hope it still applies to what they are
 * looking at. Beside the cursor, the answer and the thing it answers about are
 * the same glance.
 *
 * It flips to the other side near an edge, on the room actually left rather
 * than on which half the cursor is in: a panel that turns over in the middle of
 * a wide hero jumps for no reason the reader can see.
 *
 * **It reads the stack, not the pixel.** A track in front of a hull is two
 * layers and one shot, and the whole point of showing it as a list is that a
 * player can see which of the two stopped them.
 */
export function ArmourReadout({ reading }: { reading: Reading | null }) {
  const { t } = useTranslation("components/tanks/detail/viewer/readout");
  if (!reading) return null;
  const { impact, at, size } = reading;
  const { odds, effective, layers, colour, outcome } = impact;
  const flipX = at.x + NEEDS.width > size.width;
  const flipY = at.y + NEEDS.height > size.height;
  const label =
    outcome && outcome !== "through" ? t(`outcome.${outcome}`) : "";
  const percent = odds === null ? null : Math.round(odds * 100);
  const verdict =
    percent === null
      ? label
      : label
        ? t("verdict-with-outcome", { outcome: label, percent })
        : t("verdict", { percent });
  return (
    <div
      // Above everything else laid on the band. It is not furniture but an
      // answer about the pixel under the cursor, and it comes earlier in the
      // document than the panels it crosses, so at an equal depth they win:
      // the cost panel was printing straight through it.
      className="pointer-events-none absolute z-30 w-64 rounded-lg border border-fd-border/60 bg-fd-background/80 p-3 text-xs backdrop-blur"
      style={{
        left: at.x,
        top: at.y,
        transform: `translate(${flipX ? `calc(-100% - ${GAP}px)` : `${GAP}px`}, ${
          flipY ? `calc(-100% - ${GAP}px)` : `${GAP}px`
        })`,
      }}
    >
      <div className="mb-2 font-medium tracking-wide text-fd-muted-foreground uppercase">
        {t("impact")}</div>
      <ul className="space-y-1">
        {layers.map((layer, i) => (
          // **It wraps rather than truncates.** The name gave way to the
          // reading beside it, and a reading is long in most languages: in
          // French "20 mm à 7° · blindage surclassé → 20 mm" filled the row on
          // its own, the name shrank to nothing and the reading sat pushed to
          // the right of an empty gap. Wrapped, the reading drops under the
          // name and stays on the right, and neither is lost.
          <li
            key={`${layer.part}-${layer.name}-${i}`}
            className="flex flex-wrap justify-between gap-x-3"
          >
            <span className="min-w-0 break-words text-fd-foreground">
              {layer.name}
              {layer.spaced ? (
                <span className="text-fd-muted-foreground"> {t("screen")}</span>
              ) : null}
            </span>
            <span className="ml-auto text-right text-fd-muted-foreground">
              {line(layer, t)}
            </span>
          </li>
        ))}
      </ul>
      {effective !== null ? (
        <div className="mt-2 flex justify-between border-t border-fd-border/60 pt-2 text-fd-muted-foreground">
          <span>{t("effective")}</span>
          <span className="text-fd-foreground">{Math.round(effective)} mm</span>
        </div>
      ) : null}
      {verdict ? (
        <div
          className="mt-2 rounded px-2 py-1 text-center font-medium"
          style={{ background: ink(colour), color: readableOn(colour) }}
        >
          {verdict}
        </div>
      ) : null}
    </div>
  );
}
