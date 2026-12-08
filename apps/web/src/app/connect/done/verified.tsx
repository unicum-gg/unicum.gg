"use client";

import { Crest, CrestKind } from "@/components/entity/badges/crest";

/**
 * The verified crest, on the one page that earns it.
 *
 * A wrapper rather than a copy: `Crest` holds its own `useId`, so it is a
 * client component, and this page is a server one. Drawing the hexagon again
 * here would be the same mark free to drift from the one the site puts beside
 * every name.
 */
export function VerifiedCrest({ size = 14 }: { size?: number }) {
  return <Crest kind={CrestKind.Verified} size={size} />;
}
