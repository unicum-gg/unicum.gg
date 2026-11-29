"use client";

import { createContext } from "react";

/**
 * How the stage tells the hero that the model is missing and the hangar
 * photograph is showing instead.
 *
 * The hero follows the page's theme while the vehicle stands in its own room,
 * and goes dark when the photograph takes over, because the photograph is dark
 * whatever the theme and the title and fades over it are drawn for that. The
 * stage knows which of the two is on screen and the hero holds the class, so
 * this is the one fact passed between them.
 */
export const HeroPhotoContext = createContext<(shown: boolean) => void>(
  () => {},
);
