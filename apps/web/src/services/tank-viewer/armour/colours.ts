// What a shot's outcome is painted in.
//
// These are the game's own answers made legible, not a palette choice, which is
// why they are not read from the site's tokens the way the floor is: red for a
// shot that never gets through and green for one that always does is a
// convention a player already knows, and moving it to fit a theme would cost
// more than it gained.
//
// Its source of truth stays `unicum-gg/wot.build`, `preview/live.html`.

/**
 * What a shell does where it lands.
 *
 * How often the shot gets through is a sliding thing, not three buckets, so it
 * reads as a ramp: red where it never does, through yellow at even odds, to
 * green where it always does. Two answers sit outside that scale and get a
 * colour of their own, because neither is a matter of odds: a shell that glances
 * off, and one whose calibre is three times the plate and so cannot be turned
 * away at all.
 */
export const RAMP = { none: 0xff0000, even: 0xffff00, always: 0x00ff00 } as const;

/** Anything that is not armour reads as one neutral grey. */
export const NOT_ARMOUR = 0xa6a6a6;

/**
 * The observation devices, which are neither armour nor quite a module like the
 * others: they are the thing a player aims at to blind a tank without killing
 * it, so they get a colour that says "here", not "steel".
 */
export const OPTICS = 0xe14dff;

/**
 * The answers that sit outside the odds. What each one means is said in the
 * reader's language, under `outcome.<key>` of the readout's catalogue.
 */
export const OUTCOME = {
  ricochet: { colour: 0xff66ff },
  overmatch: { colour: 0x00ffff },
  screen: { colour: NOT_ARMOUR },
  module: { colour: NOT_ARMOUR },
  unknown: { colour: NOT_ARMOUR },
} as const;

/**
 * A colour handed to the shader as the value that must reach the screen.
 *
 * **These are not lights, they are labels.** Given to three the usual way, a
 * colour is taken as sRGB and converted into the renderer's linear working
 * space, and this view composites through a float target of its own rather than
 * one of three's materials, so nothing ever converts it back. Every grey then
 * arrives about a stop darker than it was chosen to be.
 */
export function swatch(three: typeof import("three"), hex: number) {
  return new three.Color().setHex(hex, three.NoColorSpace);
}

/** The colours the armour views paint with, as CSS. */
export const ink = (colour: number) => `#${colour.toString(16).padStart(6, "0")}`;

/**
 * Whether a swatch needs dark text on it.
 *
 * **On the contrast the eye actually gets, not on a weighted average of the
 * channels.** The obvious rule, add the channels up and cut at the middle, put
 * pure green at 149.7 against a threshold of 150 and so asked for white text on
 * it, at a ratio of 1.37 to 1. A third of a unit either way decided whether a
 * badge could be read at all.
 *
 * This is WCAG's relative luminance, and rather than compare it to a number it
 * works out what black and what white would each give and takes the better one.
 * A colour added to the palette later cannot land on the wrong side of a
 * constant nobody remembers choosing.
 */
export const readableOn = (colour: number) => {
  const channel = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * channel((colour >> 16) & 255) +
    0.7152 * channel((colour >> 8) & 255) +
    0.0722 * channel(colour & 255);
  const onBlack = (luminance + 0.05) / 0.05;
  const onWhite = 1.05 / (luminance + 0.05);
  return onBlack > onWhite ? "#101010" : "#ffffff";
};
