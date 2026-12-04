import type { VehicleAbility } from "@unicum.gg/wargaming";
import {
  VehicleModeKind,
  type AppliedFieldMod,
  type VehicleMode,
} from "@unicum.gg/shared";

/**
 * The client's `dynAttrs` an ability modifies, against the attribute the
 * configurator already folds into the same characteristic.
 *
 * Every one of these is a factor the field modifications and the equipment
 * already move, so an ability composes with the rest of the build exactly as
 * they do, and its tooltip rows are labelled by the same table. The top speeds
 * are the one place the type matters: the client scales them (`maxSpeed`) or
 * shifts them in km/h (`fwMaxSpeedBonus`), and the configurator's speed field
 * honours both, keyed by the op the client wrote.
 *
 * What is not here changes nothing a table shows (the Strv's wheel correction,
 * an impulse), and is left out rather than labelled.
 */
const ATTRIBUTE: Record<string, string> = {
  "dynAttrs/engine/power": "miscAttrs/enginePowerFactor",
  "dynAttrs/vehicle/rotationSpeed": "miscAttrs/onMoveRotationSpeedFactor",
  "dynAttrs/vehicle/maxSpeed/forward": "miscAttrs/forwardMaxSpeedKMHTerm",
  "dynAttrs/vehicle/maxSpeed/backward": "miscAttrs/backwardMaxSpeedKMHTerm",
  "dynAttrs/vehicle/fwMaxSpeedBonus": "miscAttrs/forwardMaxSpeedKMHTerm",
  "dynAttrs/vehicle/bkMaxSpeedBonus": "miscAttrs/backwardMaxSpeedKMHTerm",
  "dynAttrs/gun/aimingTime": "miscAttrs/gunAimingTimeFactor",
  "dynAttrs/gun/reloadTime": "miscAttrs/gunReloadTimeFactor",
  "dynAttrs/multShotDispersionFactor": "miscAttrs/multShotDispersionFactor",
  "dynAttrs/chassis/shotDispersionFactors/movement":
    "miscAttrs/chassis/shotDispersionFactors/movement",
  "dynAttrs/chassis/shotDispersionFactors/rotation":
    "miscAttrs/chassis/shotDispersionFactors/rotation",
  "dynAttrs/gun/shotDispersionFactors/turretRotation":
    "miscAttrs/gun/shotDispersionFactors/turretRotation",
};

/**
 * Bonuses an ability states as a parameter of its own rather than a modifier,
 * each a fraction added to one (`-0.8` is a fifth of the traverse left).
 *
 * Only the BZ-79's booster does this today, and the client confirms the reading
 * in the same block: its `kpi` lists the ground rotation at 0.2 beside the
 * `addRotationSpeedBonus` of -0.8.
 */
const PARAM_BONUS: Record<string, string> = {
  addMaxSpeedForwardBonus: "miscAttrs/forwardMaxSpeedKMHTerm",
  addRotationSpeedBonus: "miscAttrs/onMoveRotationSpeedFactor",
};

/**
 * A timed ability as a mode the characteristics switch can show: the vehicle
 * as it stands while the ability runs. Null where nothing it changes is a
 * characteristic, so a switch is never offered that moves no number.
 */
export function abilityMode(ability: VehicleAbility): VehicleMode | null {
  const factors: AppliedFieldMod[] = [];
  for (const m of ability.modifiers) {
    const attribute = ATTRIBUTE[m.name];
    if (!attribute) continue;
    if (m.op === "mul" ? m.value === 1 : m.value === 0) continue;
    factors.push({ attribute, type: m.op, value: m.value });
  }
  for (const [param, attribute] of Object.entries(PARAM_BONUS)) {
    const bonus = ability.params[param];
    if (bonus === undefined || bonus === 0) continue;
    factors.push({ attribute, type: "mul", value: 1 + bonus });
  }
  if (factors.length === 0) return null;
  return {
    kind: VehicleModeKind.Ability,
    // An ability is pressed, not deployed into: it takes effect at once and
    // ends on its own.
    switchOnTime: 0,
    switchOffTime: 0,
    factors,
    depression: null,
    elevation: null,
    duration: ability.duration,
    cooldown: ability.cooldown,
    charges: ability.charges,
  };
}
