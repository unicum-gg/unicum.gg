"use client";

import Image from "next/image";
import Link from "@/components/link";
import { toRoman } from "roman-numerals";
import { NationFlag } from "@/components/tanks/nation-flag";
import type { SearchHistoryItem } from "@/hooks/use-search-history";
import { TankActionsMenu } from "@/components/tanks/detail/actions-menu";
import { useVehicleArrival } from "@/components/tanks/detail/arrival";
import { TankCost } from "@/components/tanks/detail/cost";
import { TankDetailTabs } from "@/components/tanks/detail/tab-bar";
import { TankDetailTab } from "@/components/tanks/detail/tabs";
import { TankRender } from "@/components/tanks/detail/render";
import {
  HERO_BAND,
  HERO_COLUMN,
} from "@/components/tanks/detail/viewer/column";
import { TankStage } from "@/components/tanks/detail/viewer/stage";
import type { HeroShell } from "@/components/tanks/detail/viewer/shell-rules";
import { VehicleName } from "@/components/tanks/detail/vehicle-name";
import { CommunityHeroBadge } from "@/components/tanks/detail/community/hero-badge";
import type { TankVideoCardData } from "@/components/tanks/detail/videos/card";
import {
  TankHero,
  TankVideoHeroPlayer,
} from "@/components/tanks/detail/videos/player";
import { TankVideosLiveProvider } from "@/components/tanks/detail/videos/live-provider";
import { AmmoChoiceProvider } from "@/components/tanks/detail/ammo-context";
import { VehicleModeProvider } from "@/components/tanks/detail/mode-context";
import { HeroShownProvider } from "@/components/tanks/detail/hero-context";
import { BuildLinkProvider } from "@/components/tanks/detail/build-context";
import { HeroCompare } from "@/components/tanks/detail/hero-compare";
import { HeroOpenTank } from "@/components/tanks/detail/hero-open-tank";
import { VehicleRoleIcon } from "@/components/tanks/vehicle-role-icon";
import { CommonTestBadge } from "@/components/entity/badges/common-test-badge";
import { VehicleTypeIcon } from "@/components/tanks/vehicle-type-icon";
import { Panel, PanelSeparator } from "@/components/panel";
import ROUTES from "@/constants/routes";
import {
  EVENT_BOSS_ROLE,
  type PaintLock,
  type TankSpec,
  type VehicleMeta,
  roleSuffix,
} from "@unicum.gg/shared";
import { Region, REGION_LABEL, hangarBgUrl } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";

/**
 * Everything a tank page keeps while you move around it: the hero, the tab bar
 * and the video player behind them.
 *
 * It lives in the segment's layout rather than in each tab, which is what makes
 * a video survive a tab change. Next only re-renders the segment below a shared
 * layout, so the player keeps its iframe, its playhead and its sound while the
 * panel underneath is replaced. Rendered per tab, the same markup would tear the
 * player down and start the video over, which is the one thing someone watching
 * a battle notices.
 */
export function TankShell({
  region,
  slug,
  tankId,
  meta,
  model,
  specs,
  videos,
  available,
  rating,
  basedOn,
  builds,
  shells,
  mechanic,
  paintLock,
  shopUrl,
  shopPrice,
  children,
}: {
  region: Region;
  slug: string;
  tankId: number;
  meta: VehicleMeta;
  /**
   * Which build of the geometry mirror this page resolved, handed to the hero
   * so it reads the same one the markup preloaded rather than resolving its
   * own. Absent for a vehicle the mirror does not carry.
   */
  model?: { root: string; path: string; worn: string | null } | null;
  /** For the price badge in the hero corner. */
  specs: TankSpec | null;
  /** Approved community videos, plus the reader's own queued ones once the
   * provider has fetched them. The player resolves `?battle=` against this. */
  videos: TankVideoCardData[];
  /** The tabs that have something to show for this tank. */
  available: TankDetailTab[];
  /** The rounds the hero's armour view can answer for, standard one first.
   * Empty where the client publishes too little about any of them to answer. */
  shells?: Record<string, HeroShell[]>;
  /**
   * Which mechanic this vehicle's second state is, where it has one.
   *
   * The client tags all seven of them `siegeMode`, so without this the hero
   * offers a Panhard EBR a siege button for what is its road mode.
   */
  mechanic?: string | null;
  /**
   * Why the game refuses to dress this vehicle, where it does.
   *
   * Handed down from the payload rather than worked out in the hero: the
   * geometry mirror publishes a wardrobe for a locked vehicle like any other,
   * so the picture has no way of knowing on its own.
   */
  paintLock?: PaintLock | null;
  /** The vehicle's page in the region's Premium Shop, when it is on sale. */
  shopUrl?: string | null;
  /** The price that shop publishes for it, where it publishes one (China). */
  shopPrice?: { amount: number; currency: string } | null;
  /** The community's verdict, for the badge under the title. Only the two
   * figures the badge draws, not the whole summary: the hero renders on every
   * tab and has no use for thirty reviews. */
  rating: { overall: number | null; votes: number };
  /** The vehicle this one was made from, where the client says it is one. */
  basedOn?: { name: string; slug: string } | null;
  /**
   * Every module combination, paired with the game's own name for each module.
   *
   * The hero reads the configurator's own URL to know which one is showing, so
   * the vehicle on screen carries the gun the reader picked. Only the two
   * fields that takes: the specs behind each build are the tab's business.
   */
  builds?: {
    modules: Record<string, number | null>;
    keys: Record<string, string>;
  }[];
  children: React.ReactNode;
}) {
  // Where the page opens, for a reader who has just arrived at this vehicle
  // rather than moved around inside it.
  useVehicleArrival();
  const { t } = useTranslation("components/tanks/detail/shell");
  const { t: tShell } = useTranslation("components/tanks/detail/shell");
  const { t: tNations } = useTranslation("game/nations");
  const { t: tClasses } = useTranslation("game/vehicle-classes");
  const { t: tGame } = useTranslation("game/vocabulary");
  const tierLabel = meta.tier ? toRoman(meta.tier) : String(meta.tier);
  // Wargaming's own words for the class and the nation, read from its API into
  // `game/vehicle-classes` and `game/nations`, so the pill and the sentence say
  // what the player's garage says.
  const classLabel = tClasses(meta.type);
  const roleSfx = roleSuffix(meta.role);

  const favoriteItem: SearchHistoryItem = {
    kind: "tank",
    region,
    tank: {
      tank_id: tankId,
      slug,
      name: meta.name,
      short_name: meta.shortName,
      is_common_test: meta.isCommonTest,
      tag: meta.tag,
      tier: meta.tier,
      nation: meta.nation,
      type: meta.type,
      is_premium: meta.isPremium,
    },
  };

  return (
    // The provider spans the hero and the tab below it: a video card is what
    // you click, the hero is where it plays. The Live wrapper revalidates the
    // published list from the browser, so an approved video shows without
    // waiting out the cached shell (see live-provider). It sets `ownTankSlug`
    // itself to fold in the reader's own queued rows.
    <TankVideosLiveProvider region={region} slug={slug} initialVideos={videos}>
      <AmmoChoiceProvider>
        <VehicleModeProvider>
          <HeroShownProvider>
            <BuildLinkProvider>
              {/* **The one band that runs the full width of the page.** The studio is a
        room the vehicle stands in, and a room that stops at the text column
        reads as a picture of a room. What stays in the column is everything
        meant to be read: the title, the cost, the controls. The side rules go
        with it, since a rule at the edge of the window marks nothing. */}
              <Panel
                screenLines={false}
                className="border-x-0 border-b border-fd-border"
              >
                {/* **The hero follows the page's theme, except over the photograph.**
            The vehicle stands in a room of its own (a floor and a grid read off
            the palette), so it belongs to whichever theme the page is in. The
            hangar photograph that stands in for a missing model is dark in both
            themes, and the title and fades over it are drawn for that, so the
            hero carries `dark` while it shows (`TankHero`, told by the stage).
            Carrying `dark` re-resolves every design token inside this subtree,
            so the fades, the spotlight and the text move together.
            `text-fd-foreground` is needed because `color` is inherited as a
            computed value from `body`, so it would not pick the re-resolved
            token on its own.

            **And `bg-background` for the same reason as the text.** A class
            re-resolves the tokens here but paints nothing with them, and a
            transparent hero shows the page through it. It is `--background`
            and not fumadocs' `--fd-background`: the two are separate tokens
            and not the same colour, so the `fd-` one made the hero a shade off
            the page it sits in rather than continuous with it. */}
                {/* **Three layers on a desk, three blocks on a phone.** The title,
            the studio and the cost are stacked on top of each other here, which
            is the whole design at 1280 and unreadable at 390: a 300px band held
            a 210px dial, an 84px control bar, a 125px cost panel and the title,
            and every one of them was drawn over the others (the dial ended up
            63px ABOVE the hero, in the nav). Below `sm` the hero is a flex
            column instead and each of the three takes its own turn, in the
            order they read: what the tank is, what it looks like, what it
            costs. Above `sm` nothing moves: the column is `block` again and
            every layer goes back to `absolute inset-0`. */}
                <TankHero className="relative flex flex-col overflow-hidden bg-background text-fd-foreground sm:block sm:min-h-0">
                  {/* The studio: the picture, its light, and the controls that
              belong to it. One box, so it is one band on a phone and the full
              hero on a desk. */}
                  <div className="relative order-2 h-[26rem] w-full shrink-0 sm:absolute sm:inset-0 sm:h-auto">
                  {/* Soft spotlight behind the vehicle. It is what lights the plate
              once the model has replaced the photograph. */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(52%_66%_at_57%_36%,var(--color-fd-secondary)/45%,transparent_72%)]"
                  />
                  {/* High-res vehicle render, full-bleed.
              It stays the hero's first paint: the model behind it is megabytes
              of meshes and textures, and a vehicle the geometry mirror does not
              carry has nothing else to show. */}
                  <TankStage
                    code={meta.tag}
                    pinnedRoot={model?.root}
                    pinnedPath={model?.path}
                    pinnedWorn={model?.worn}
                    shells={shells}
                    builds={builds}
                    mechanic={mechanic}
                    paintLock={paintLock}
                    backdrop={
                      <>
                        {/* The exact hangar-floor backdrop WG's own tankopedia detail
                    page uses (1920x900, matching the render), served from its
                    portal CDN. `latest` keeps the URL stable across client
                    version bumps. Wrapped rather than inset directly: `fill`
                    writes its own inline `inset: 0`, which no class can
                    override. */}
                        <div className="absolute inset-x-0 top-0 bottom-px overflow-hidden">
                          <Image
                            src={hangarBgUrl(region, "webp")}
                            alt=""
                            aria-hidden
                            fill
                            priority
                            sizes="100vw"
                            className="object-cover object-center"
                          />
                        </div>
                        {/* The fades belong to the picture and go with it.
                    
                    They exist to keep the title legible over a photograph of a
                    lit hangar. Once the model is standing on a dark plate there
                    is nothing left to darken, and all they do is lie across the
                    vehicle, which by then sits further left than the render did.

                    Both stop a pixel short of the bottom. The hero's height is
                    fractional, coming from an aspect ratio, so its last device
                    row is shared with the panel's bottom border, and a fade that
                    is opaque `fd-background` down there takes most of that row:
                    the border came out thinner than every other rule on the
                    page. */}
                        <div className="absolute inset-x-0 top-0 bottom-px bg-linear-to-r from-fd-background from-0% via-fd-background/30 via-26% to-transparent to-58%" />
                        <div className="absolute inset-x-0 top-0 bottom-px bg-linear-to-br from-fd-background from-0% via-fd-background/20 via-28% to-transparent to-55%" />
                      </>
                    }
                  >
                    <TankRender
                      tag={meta.tag}
                      region={region}
                      slug={slug}
                      name={meta.name}
                    />
                  </TankStage>
                  {/* Everything positioned against the column rather than the window,
              so the corners it hangs from are the page's own. It passes clicks
              through and its children take them back, or the whole band would
              stop the vehicle being turned.

              It also draws the column's own two rules, which is what keeps the
              band from reading as a hole in the page: the studio runs past them
              but they carry straight on into the panels below, so the column is
              still there to be seen even where nothing is sitting in it. Drawn
              here rather than by the Panel, whose rules would now be at the
              edges of the window, and on this layer rather than on the title's,
              which stops at its own content once there is no aspect to stretch
              it. */}
                  <div
                    className={`pointer-events-none absolute inset-0 border-x border-fd-border ${HERO_COLUMN}`}
                  >
                    <div className="pointer-events-auto absolute right-4 top-4 z-20 flex items-center gap-1.5">
                      {/* Beside the actions rather than inside them: putting a
                    vehicle against another is one click, and a menu is where
                    one-click things go to be found later. */}
                      {/* Opening another vehicle first, comparing second: one is
                    leaving this tank and the other is bringing something to
                    it, and the order reads as the narrower ask coming last. */}
                      <HeroOpenTank region={region} slug={slug} />
                      <HeroCompare region={region} slug={slug} />
                      <TankActionsMenu
                        region={region}
                        tankId={tankId}
                        tag={meta.tag}
                        name={meta.name}
                        slug={slug}
                        favoriteItem={favoriteItem}
                      />
                    </div>
                  </div>
                  </div>
                  {/* Left in flow rather than positioned with the rest: on a wide
              screen this block is what gives the hero its height, through the
              band's aspect, so taking it out of the flow would collapse it.
              First of the three on a phone: the reader wants to know which tank
              they opened before they are shown it. */}
                  <div
                    className={`pointer-events-none relative order-1 z-10 ${HERO_COLUMN} ${HERO_BAND}`}
                  >
                    {/* **The words let the vehicle through.** They sit over the studio
              and they are not a surface anyone means to touch, so catching the
              pointer there only stopped the tank being turned from the corner
              of the band it fills. What can actually be used takes the pointer
              back, one by one rather than by matching on tag names, so adding
              something interactive here is a deliberate act. The cost is that
              the name is no longer selectable. */}
                    <div className="pointer-events-none space-y-2 px-6 py-8 sm:px-10 sm:py-10">
                      <div className="flex flex-wrap items-center gap-2 text-sm uppercase tracking-wide text-fd-muted-foreground">
                        <span className="font-semibold text-brand">
                          {tierLabel}
                        </span>
                        <NationFlag
                          nation={meta.nation}
                          region={region}
                          variant="flag"
                        />
                        <VehicleTypeIcon
                          type={meta.type}
                          premium={meta.isPremium}
                        />
                        <span>{classLabel}</span>
                        {roleSfx && (
                          <span className="flex items-center gap-1">
                            <VehicleRoleIcon role={roleSfx} size={14} />
                            {tGame(`vehicle-roles.${roleSfx}`)}
                          </span>
                        )}
                        {meta.isReward ? (
                          <span className="text-[#4FC4D9]">{t("reward")}</span>
                        ) : meta.isPremium ? (
                          <span className="text-[#FAB81B]">{t("premium")}</span>
                        ) : null}
                        {meta.eventRole !== null && (
                          <span className="text-[#F2555A]">
                            {t(meta.eventRole === EVENT_BOSS_ROLE ? "boss" : "bot")}
                          </span>
                        )}
                        {meta.isCommonTest && (
                          <span className="pointer-events-auto">
                            <CommonTestBadge size={15} />
                          </span>
                        )}
                      </div>
                      <h1 className="max-w-sm font-heading text-4xl font-bold tracking-tight md:text-5xl">
                        <VehicleName name={meta.name} variant={meta.variant} />
                      </h1>
                      <p className="max-w-sm text-sm text-fd-muted-foreground">
                        {tShell("subtitle", {
                          region: REGION_LABEL[region],
                          tier: tierLabel,
                          nation: tNations(meta.nation),
                          class: classLabel.toLowerCase(),
                          tank: meta.name,
                        })}
                      </p>
                      {/* **What the tank is underneath.** A reissue, an event variant or
                  a reskin is another vehicle wearing something else, and the
                  client says which: either it draws that tank's meshes outright
                  or it points every hit tester at that tank's armour. Worth a
                  line, because it is the same tank to shoot at. */}
                      {basedOn ? (
                        <p className="pointer-events-auto max-w-sm text-sm text-fd-muted-foreground">
                          {tShell("based-on")}{" "}
                          <Link
                            href={`/${region}/tanks/${basedOn.slug}`}
                            className="font-medium text-fd-foreground underline-offset-4 transition-colors hover:text-brand hover:underline"
                          >
                            {basedOn.name}
                          </Link>
                        </p>
                      ) : null}
                      {/* `w-fit` so it takes the pointer back over the stars alone and
                not across a band the width of the column. A bot has no vote to
                show and can never get one, so it leaves the badge out. */}
                      {meta.eventRole === null && (
                        <div className="pointer-events-auto w-fit">
                          <CommunityHeroBadge
                            region={region}
                            slug={slug}
                            overall={rating.overall}
                            votes={rating.votes}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Nobody can buy an event's bot, and the client prices it at a
                  placeholder single credit, so it has no cost to show. */}
                  {specs && meta.eventRole === null && (
                    /* Marked so the viewer's dial can stand clear of it. The two
                share this corner from different components, one of them
                rendered on the server with no ref to hand over, and the dial
                used to guess a height that fits a tech-tree tank's five lines
                and floats a long way above a premium's one. The measurement is
                what makes the phone layout free: with the panel below the
                studio rather than inside it, the gap to clear comes out
                negative and the dial drops back to its own corner.

                Its own layer rather than sitting with the actions, because the
                two want different things on a phone: the actions stay over the
                picture, and the cost is a table to read under it. */
                    <div
                      className={`relative order-3 z-10 ${HERO_COLUMN} sm:pointer-events-none sm:absolute sm:inset-0`}
                    >
                      <div
                        data-hero-cost
                        className="px-6 pt-6 pb-8 sm:pointer-events-auto sm:absolute sm:right-6 sm:bottom-6 sm:p-0"
                      >
                        <TankCost
                          specs={specs}
                          region={region}
                          isReward={meta.isReward}
                          shopUrl={shopUrl ?? null}
                          shopPrice={shopPrice ?? null}
                        />
                      </div>
                    </div>
                  )}
                  {/* Covers everything above while a battle is playing, so the hero
              doubles as the player instead of the page growing a second one. */}
                  <TankVideoHeroPlayer />
                </TankHero>
              </Panel>

              <div className="mx-auto w-full max-w-7xl">
                <PanelSeparator />

                <TankDetailTabs
                  basePath={ROUTES.TANK(region, slug)}
                  available={available}
                />

                {children}
              </div>
            </BuildLinkProvider>
          </HeroShownProvider>
        </VehicleModeProvider>
      </AmmoChoiceProvider>
    </TankVideosLiveProvider>
  );
}
