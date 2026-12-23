import type { Region } from "@unicum.gg/wargaming";
import {
  eventItemPicture,
  iconUrl,
  UNKNOWN_ITEM,
  UNKNOWN_SHELL,
} from "@unicum.gg/shared";
import type { PlayerBattle } from "@unicum.gg/core/battles/read";
import {
  devicePicture,
  loadoutIcons,
  type LoadoutIcon,
} from "@unicum.gg/core/tanks/loadout-icons";
import {
  fieldModSlots,
  getTankFieldMods,
  type FieldModSlot,
} from "@unicum.gg/core/wargaming/wot/tanks/field-mods";
import { gradeOverlay } from "@/components/players/detail/tanks/loadout-marks";
import { getTranslation } from "@/lib/translations.server";

/**
 * Battle rows as the Battles list draws them: the loadout keys the database
 * hands back turned into named pictures, in one language.
 *
 * Shared by every endpoint that answers with battle rows (a player's Battles
 * tab, a vehicle's best battles) so a battle is drawn the same way wherever it
 * appears. Lifted out of the player endpoint, where it was written first.
 */
export async function pictureBattleRows(
  region: Region,
  battles: PlayerBattle[],
  served: string,
) {
  // One catalogue per DISTINCT vehicle, not per row. A page of twenty
  // battles is usually two or three tanks, and a cold catalogue read pulls
  // a vehicle's whole profile; asking once per row would have made the list
  // pay for the preview twenty times over to draw the same three pictures.
  // Nothing is read at all for a page whose battles carry no loadout.
  // A vehicle the client never named has no catalogue entry to read, so it is
  // left out of every lookup below rather than guessed at. The row still
  // draws: it shows the loadout without the pictures a tank would have named.
  const tanks = [
    ...new Set(
      battles
        .filter((battle) => battle.devices?.length || battle.consumables?.length)
        .map((battle) => battle.own.tank)
        .filter((tank): tank is number => tank !== null),
    ),
  ];
  // The dictionaries that name equipment, so the preview boxes can carry a
  // tooltip. In the language the URL names, so the answer stays one per URL
  // and a shared cache cannot hand one reader another's.
  const [{ t: tEquipment }, { t: tGame }, { t: tBattles }] = await Promise.all([
    getTranslation("game/equipment", served),
    getTranslation("game/vocabulary", served),
    getTranslation("components/players/detail/overview/battles", served),
  ]);
  const unknownItem = tBattles("unknown-item");
  // The field modifications, resolved once per (vehicle, packed value).
  // Keyed on both because the same tank with a different tree position is a
  // different answer, and because a player's twenty battles on one tank with
  // one build collapse to a single resolution.
  const mods = new Map<string, FieldModSlot[]>();
  await Promise.all(
    [
      ...new Map(
        battles.flatMap((battle) => {
          const tank = battle.own.tank;
          const packed = battle.fieldModsPacked;
          if (!packed?.length || tank === null) return [];
          return [[`${tank}:${packed.join(",")}`, { tank, packed }] as const];
        }),
      ).entries(),
    ].map(async ([key, { tank, packed }]) => {
      mods.set(key, await fieldModSlots(region, tank, packed));
    }),
  );
  // How many pairs each vehicle's tree offers, for the rows that carry a
  // loadout and no modification at all: a player who has taken none still has
  // the tree's slots, and they are drawn empty rather than left out, so a row
  // says "none of seven" instead of looking like a vehicle with no tree.
  const pairs = new Map<number, number>();
  await Promise.all(
    [
      ...new Set(
        battles
          .filter(
            (battle) =>
              (battle.devices?.length || battle.consumables?.length) &&
              !battle.fieldModsPacked?.length,
          )
          .map((battle) => battle.own.tank)
          .filter((tank): tank is number => tank !== null),
      ),
    ].map(async (tank) => {
      const tree = await getTankFieldMods(region, tank).catch(() => null);
      pairs.set(tank, tree?.steps.filter((step) => step.pair).length ?? 0);
    }),
  );
  const pictures = new Map<number, Map<string, LoadoutIcon>>();
  await Promise.all(
    tanks.map(async (tank) => {
      pictures.set(tank, await loadoutIcons(region, tank));
    }),
  );

  return battles.map(
    ({
      devices,
      boosters,
      consumables,
      shells,
      fieldModsPacked,
      deviceSetups,
      ammoSetups,
      ...battle
    }) => {
      // Both lookups are keyed on a tank, so an unnamed one has neither
      // pictures nor a tree: the loadout is drawn with what the row carries.
      const tank = battle.own.tank;
      const icons = tank === null ? undefined : pictures.get(tank);
      const slots = tank === null ? 0 : (pairs.get(tank) ?? 0);
      const name = namer(tEquipment, icons, unknownItem);
      return {
        ...battle,
        startedAt: battle.startedAt.toISOString(),
        ...(devices?.length
          ? { devices: pictured(devices, icons, name) }
          : {}),
        ...(boosters?.length
          ? { boosters: pictured(boosters, icons, name) }
          : {}),
        ...(consumables?.length
          ? { consumables: pictured(consumables, icons, name) }
          : {}),
        // The second setup, beside the one played, pictured the same way.
        ...(deviceSetups
          ? {
              deviceSetups: {
                active: deviceSetups.active,
                layouts: deviceSetups.layouts.map((layout) => ({
                  devices: pictured(layout.devices, icons, name),
                  boosters: pictured(
                    layout.boosters.length ? layout.boosters : [null],
                    icons,
                    name,
                  ),
                })),
              },
            }
          : {}),
        ...(ammoSetups
          ? {
              ammoSetups: {
                active: ammoSetups.active,
                layouts: ammoSetups.layouts.map((layout) => ({
                  consumables: pictured(layout.consumables, icons, name),
                  shells: layout.shells.map((shell) => shellPicture(shell, tGame, unknownItem)),
                })),
              },
            }
          : {}),
        // Shells need no catalogue: the round's KIND picks its icon, and
        // that is one folder on the assets mirror rather than something
        // the vehicle's own profile has to answer for. The kind names
        // itself through the same block the tank pages read, so a round
        // is called the same thing everywhere.
        ...(shells?.length
          ? {
              shells: shells.map((shell) => shellPicture(shell, tGame, unknownItem)),
            }
          : {}),
        ...(fieldModsPacked?.length
          ? {
              fieldMods: (
                mods.get(`${battle.own.tank}:${fieldModsPacked.join(",")}`) ?? []
              ).map((mod) => {
                // Untaken pairs come back as empty slots, which is how a
                // row says three of seven rather than just three.
                if (!mod.key) {
                  return { filled: false, name: null, image: null, overlay: null };
                }
                // The dictionary first, as everywhere else here: the
                // catalogue's name is Wargaming's encyclopedia one,
                // which is English on this region.
                const translated = name(mod.key);
                return {
                  filled: true,
                  name: translated === mod.key ? mod.name : translated,
                  image: mod.image,
                  overlay: null,
                };
              }),
            }
          : slots > 0
            ? {
                fieldMods: Array.from({ length: slots }, () => ({
                  filled: false,
                  name: null,
                  image: null,
                  overlay: null,
                })),
              }
            : {}),
      };
    },
  );
}

/**
 * An item's name in the reader's language, the dictionary first.
 *
 * The same order the battle panel uses, and for the same reason: the
 * catalogue carries Wargaming's encyclopedia name, which is English on this
 * region, while the dictionary is the game client's own and is translated. A
 * missing key comes back AS the key from these dictionaries, which is how they
 * report a gap, so that is what the comparison tests. A key under the `unknown:`
 * prefix is an item neither source holds, and its number means nothing to a
 * reader.
 */
function namer(
  tEquipment: (key: string) => string,
  icons: Map<string, LoadoutIcon> | undefined,
  unknownItem: string,
) {
  return (key: string): string => {
    if (key.startsWith(UNKNOWN_ITEM)) return unknownItem;
    const translated = tEquipment(key);
    if (translated !== key) return translated;
    return icons?.get(key)?.name || key;
  };
}

/**
 * A round as the row draws it, named and pictured by its kind. A round no
 * catalogue holds has no kind to name or picture; the slot stays, because it
 * is still a round in the rack.
 */
function shellPicture(
  { type: kind, count, premium }: { type: string; count: number; premium: boolean },
  tGame: (key: string) => string,
  unknownItem: string,
) {
  return kind === UNKNOWN_SHELL
    ? { name: unknownItem, image: null, count, premium }
    : {
        name: tGame(`shells.${kind}`) || kind,
        image: `${AMMO_ICONS}/${kind}.png`,
        count,
        premium,
      };
}

/** Where the round icons live, one file per kind. */
const AMMO_ICONS = iconUrl("ammopanel/ammo");

/**
 * The devices a row previews, as pictures.
 *
 * Every slot is an entry and `filled` says which are occupied, rather than a
 * null standing for a free one. A slot the player left free and a slot they
 * filled with something this deployment cannot picture are different things,
 * and both have to draw: collapsing them would quietly turn a loadout of three
 * into a loadout of two on the one surface meant to be read at a glance.
 *
 * No names. The row is a preview and names would have to be translated, which
 * would make this list vary by language and cost it the shared cache it is
 * served from; the battle's own panel names everything.
 */
function pictured(
  devices: (string | null)[],
  icons: Map<string, LoadoutIcon> | undefined,
  name: (key: string) => string,
): {
  filled: boolean;
  name: string | null;
  image: string | null;
  overlay: string | null;
  categories?: string[];
}[] {
  return devices.map((key) => {
    if (!key) return { filled: false, name: null, image: null, overlay: null };
    const entry = icons?.get(key);
    return {
      filled: true,
      name: name(key),
      image: eventItemPicture(key) ?? (icons ? devicePicture(icons, key) : null),
      // The grade badge and the category dots, so a row draws a device the
      // same way the tank page does. They were missing while this built its
      // own square instead of using the shared one, and a Bounty Rammer was
      // indistinguishable from an ordinary one.
      overlay: gradeOverlay(entry),
      ...(entry?.categories?.length ? { categories: entry.categories } : {}),
    };
  });
}

