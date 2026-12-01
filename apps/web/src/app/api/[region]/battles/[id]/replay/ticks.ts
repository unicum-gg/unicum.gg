/**
 * Clock ticks a second in every timestamp the replay answer carries.
 *
 * Hundredths, not tenths. The recording is ten samples a second, so rounding
 * the clock to tenths would quantise the timing by the whole of the gap
 * between two points, and the stutter that removal of the thinning was meant
 * to cure would come straight back through the timestamps.
 */
export const TICKS = 100;
