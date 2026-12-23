import {
  resolveStoredItem,
  resolveStoredShell,
  type LoadoutSetups,
} from "@unicum.gg/shared";

/** A round as a battle row carries it: its kind, how many, and its price. */
export interface RowShell {
  type: string;
  count: number;
  premium: boolean;
}

/** One layout of the equipment-and-directives group, as keys by slot. */
export interface RowDevicesLayout {
  devices: (string | null)[];
  boosters: (string | null)[];
}

/** One layout of the rounds-and-consumables group. */
export interface RowAmmoLayout {
  consumables: (string | null)[];
  shells: RowShell[];
}

/** A group's layouts in the client's order, and which one was played. */
export interface RowSetupGroup<T> {
  active: number;
  layouts: T[];
}

/**
 * The setup groups of a battle row, for the ones where the player HAD a choice.
 *
 * A group with a single layout is left out: the row's own flat fields already
 * are that layout, and drawing "setup 1 of 1" would be a frame around nothing.
 * The two groups are independent, as in the client, so a battle can carry its
 * second equipment setup and no second ammunition one.
 *
 * Keys and not pictures, like the rest of the row's loadout, and through the
 * same resolvers the flat columns are read with, so an event item stored under
 * its compact descriptor reads the same in both places.
 */
export function rowSetups(setups: LoadoutSetups | null | undefined): {
  deviceSetups?: RowSetupGroup<RowDevicesLayout>;
  ammoSetups?: RowSetupGroup<RowAmmoLayout>;
} {
  const devices = setups?.devices;
  const ammo = setups?.ammo;
  return {
    ...(devices && devices.layouts.length > 1
      ? {
          deviceSetups: {
            active: devices.active,
            layouts: devices.layouts.map((layout) => ({
              devices: (layout.optDevices ?? []).map(resolveStoredItem),
              boosters: (layout.boosters ?? []).map(resolveStoredItem),
            })),
          },
        }
      : {}),
    ...(ammo && ammo.layouts.length > 1
      ? {
          ammoSetups: {
            active: ammo.active,
            layouts: ammo.layouts.map((layout) => ({
              consumables: (layout.consumables ?? []).map(resolveStoredItem),
              shells: (layout.shells ?? []).map((shell) => ({
                type: resolveStoredShell(shell).type,
                count: shell.count,
                premium: shell.premium,
              })),
            })),
          },
        }
      : {}),
  };
}
