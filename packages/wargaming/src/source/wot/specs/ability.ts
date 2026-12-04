import { isObject, num, type XmlNode } from "./xml";

/** One stat change an ability applies while it runs, as the client writes it. */
export interface VehicleAbilityModifier {
  /** `mul` scales the attribute, `add` shifts it. */
  op: "mul" | "add";
  /** The client's own attribute path, e.g. `dynAttrs/engine/power`. */
  name: string;
  value: number;
}

/**
 * An ability the driver presses for a few seconds of changed characteristics,
 * read from the vehicle's own `<mechanics>` block.
 *
 * **Not a second state.** The Strv and the EBR switch between two stances and
 * carry the `siegeMode` tag, which is what WG's `vehicleprofile` reports on.
 * These vehicles carry no such tag: the FV4602 Victorious, the XM69 Hacker, the
 * BZ-79, the PTZ-78 and the Executor declare an effect that runs for `duration`
 * seconds and then waits for its cooldown, so nothing but the client file says
 * what it does.
 *
 * Reported verbatim: the block's name, its variant where the client names one
 * (the Victorious' `specBoostMode` is a `combatThrottle`), its timings and every
 * modifier. Which of those modifiers a characteristics table can show is the
 * caller's opinion, as are the block's other numeric parameters (`params`),
 * which some abilities use instead of a modifier (the BZ-79's rotation bonus).
 */
export interface VehicleAbility {
  /** The `<mechanics>` child that declares it (`specBoostMode`, `wheeledDash`). */
  block: string;
  /** Its `mechanicVariant`, where the block names one. */
  variant: string | null;
  /** Seconds the ability runs once pressed. */
  duration: number;
  /** Seconds before it can be pressed again (`reloadTime`, else `cooldown`). */
  cooldown: number | null;
  /** Seconds before it is first ready in a battle. */
  deployTime: number | null;
  /** How many times it can be pressed back to back, where it stacks charges. */
  charges: number | null;
  modifiers: VehicleAbilityModifier[];
  /** Every other numeric leaf directly under the block, verbatim. */
  params: Record<string, number>;
}

const OPS = ["mul", "add"] as const;

const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v]);

function modifiersOf(node: unknown): VehicleAbilityModifier[] {
  if (!isObject(node)) return [];
  const out: VehicleAbilityModifier[] = [];
  for (const op of OPS) {
    for (const entry of asList(node[op])) {
      if (!isObject(entry)) continue;
      const name = typeof entry.name === "string" ? entry.name.trim() : "";
      const value = num(entry.value);
      if (name && value !== null) out.push({ op, name, value });
    }
  }
  return out;
}

/**
 * The vehicle's timed ability, or null where it has none (nearly all of them).
 *
 * A block qualifies by running for a `duration` and changing something through
 * `<modifiers>`: that excludes the Strv 107-12's pillbox stance and the BV 111's
 * bustle feed, which carry modifiers but are stances of a siege the vehicle
 * already switches through, and every passive mechanic, which has no duration.
 */
export function abilityOf(root: XmlNode): VehicleAbility | null {
  const mechanics = root.mechanics;
  if (!isObject(mechanics)) return null;
  for (const [block, body] of Object.entries(mechanics)) {
    if (!isObject(body)) continue;
    const duration = num(body.duration);
    const modifiers = modifiersOf(body.modifiers);
    if (duration === null || modifiers.length === 0) continue;
    const params: Record<string, number> = {};
    for (const [key, value] of Object.entries(body)) {
      const n = typeof value === "string" ? num(value) : null;
      if (n !== null) params[key] = n;
    }
    const variant =
      typeof body.mechanicVariant === "string" ? body.mechanicVariant.trim() || null : null;
    return {
      block,
      variant,
      duration,
      cooldown: num(body.reloadTime) ?? num(body.cooldown),
      deployTime: num(body.deployTime),
      charges: num(body.reuseCount),
      modifiers,
      params,
    };
  }
  return null;
}
