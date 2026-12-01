"use client";

import { Interpolate } from "@/components/interpolate";
import { useTranslation } from "@/hooks/use-translation";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  DeviceMobileIcon,
  GithubLogoIcon,
  type Icon,
  KeyIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import { usePathname } from "@/hooks/use-pathname";
import type { ReactNode } from "react";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import STORAGE from "@/constants/storage";
import { useCookie } from "@/hooks/use-cookie";
import { useRegion } from "@/hooks/use-region";
import { cn } from "@/lib/utils";
import { isRegion, REGION_EMOJI, REGION_LABEL, REGION_PORTAL_HOST, type Region } from "@unicum.gg/wargaming";
import { RegionCapability, regionsWith } from "@unicum.gg/shared";

// The exact file this modal hands the player over to. Linking the login code
// itself, rather than the repository, is the difference between "we are open
// source" and something a suspicious player can actually go and read.
const AUTH_SOURCE_URL = `${APP.EXTERNAL.GITHUB}/blob/main/packages/core/src/auth/wargaming.ts`;

/**
 * Region picker for Wargaming.net ID login. A WG account lives on exactly one
 * region's account server, and the region a reader is browsing says nothing
 * about which: a NA player reaches us through a shared EU link like anyone
 * else. Sending them to the EU portal by default lands them on a login form
 * their account does not exist behind, and for the players who hold an account
 * on two regions it silently signs them in as the wrong one. So the region is
 * asked for here rather than inferred, and the one a login actually completed
 * on is remembered (by the callback, not by this click) for next time.
 *
 * This is the dialog body, not a standalone modal: `LoginButton` owns the
 * `Dialog` and its trigger, and only mounts this once the picker is opened.
 */
export function LoginModal({
  callbackURL,
}: {
  /**
   * Same-origin path to land on once logged in. Defaults to the page the
   * player is on, which is what the top-bar login wants: logging in is not a
   * destination, it is something you do in passing.
   */
  callbackURL?: string;
}) {
  const { t } = useTranslation("components/login-modal");
  const { region: browsing } = useRegion();
  // Read from `window` rather than `useSearchParams`, which would opt every
  // page carrying the top-bar widget out of static rendering. Safe here because
  // this body only ever mounts client-side, after a click, so there is no
  // server-rendered value for it to disagree with, and `useRegion` re-renders
  // it on navigation so the path stays current.
  const pathname = usePathname();
  const here =
    typeof window === "undefined"
      ? pathname
      : `${window.location.pathname}${window.location.search}`;
  const destination = callbackURL ?? here;
  // Read-only: the cookie is written by the WG callback once a login has
  // actually been verified, so what it holds is a region the player really
  // logged in on rather than one they clicked.
  const [stored] = useCookie(STORAGE.COOKIES.AUTH_REGION, "");
  // Their own last login beats the region they happen to be reading, which is
  // only ever a guess.
  const remembered = isRegion(stored) ? stored : null;
  const suggested = remembered ?? browsing;

  return (
    /* The dialog default width (`sm:max-w-md`), same as the share modal. The
       site's wide dialogs (`sm:max-w-3xl`) are the video-submission forms;
       something you read and click once belongs in the narrow family, even
       though the reassurance block makes it taller than it is wide. */
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t("log-in-with-wargaming-net")}</DialogTitle>
        <DialogDescription>
          {t("pick-the-region-your-world")}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        {regionsWith(RegionCapability.Login).map((region) => (
          <RegionChoice
            key={region}
            region={region}
            suggested={region === suggested}
            note={
              region === suggested
                ? remembered
                  ? t("last-used")
                  : t("browsing")
                : null
            }
            callbackURL={destination}
          />
        ))}
      </div>

      <Assurances />
    </DialogContent>
  );
}

/**
 * What a player worried about their account needs to know before clicking, and
 * nothing they cannot check themselves. We are new and we are asking them to
 * log in with the account they have spent years on, so this says where the
 * password is actually typed (Wargaming's own domain, shown on each choice
 * above), what we get back, and where to read the code that does it.
 */
function Assurances() {
  const { t: tCopy } = useTranslation("components/login-modal");
  const { t } = useTranslation("components/login-modal");
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-fd-border bg-fd-secondary/20 p-3">
      <Assurance icon={ShieldCheckIcon}>
        {t("you-sign-in-on-wargaming", { NAME: APP.NAME })}</Assurance>
      <Assurance icon={KeyIcon}>
        {t("what-wargaming-hands-back-is")}</Assurance>
      {/* The one line on Wargaming's own confirmation screen that reads as a
          reason to back out. Their list of what the token grants includes the
          "availability of associated phone number", which is the boolean
          `private.is_bound_to_phone`, and several of their translations render
          it as the service being able to ADD a phone number to the account
          (French reads "possibilité d'associer un numéro de téléphone"). No
          method in the public API can do that, and we never read that block at
          all, but the player meets their wording after they have left our page
          and there is nothing there to correct it, so it is answered here
          before they click. Deliberately says nothing about which language is
          wrong: this string is read in 36 of them. */}
      <Assurance icon={DeviceMobileIcon}>
        {t("wargamings-own-confirmation-screen")}</Assurance>
      <Assurance icon={GithubLogoIcon}>
        <Interpolate
          template={tCopy("open-source")}
          values={{
            name: APP.NAME,
            link: (
              <a
                href={AUTH_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-fd-foreground underline underline-offset-2 hover:text-brand"
              >
                {tCopy("read-the-login-code")}
                <ArrowSquareOutIcon className="size-3" weight="bold" />
              </a>
            ),
          }}
        />
      </Assurance>
    </div>
  );
}

function Assurance({
  icon: Icon,
  children,
}: {
  icon: Icon;
  children: ReactNode;
}) {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-fd-muted-foreground">
      <Icon
        aria-hidden
        className="mt-0.5 size-3.5 shrink-0 text-fd-muted-foreground"
        weight="bold"
      />
      <span>{children}</span>
    </p>
  );
}

function RegionChoice({
  region,
  suggested,
  note,
  callbackURL,
}: {
  region: Region;
  suggested: boolean;
  note: string | null;
  callbackURL?: string;
}) {
  return (
    // A real link, not a button: this leaves the app for WG's own login page,
    // so the browser should treat it as navigation (middle click, right click,
    // status bar).
    <a
      href={ROUTES.AUTH_SIGN_IN(region, callbackURL)}
      className={cn(
        "group flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
        suggested
          ? "border-brand/40 bg-brand/5 hover:bg-brand/10"
          : "border-fd-border bg-fd-secondary/30 hover:bg-fd-secondary",
      )}
    >
      <span aria-hidden className="text-xl leading-none">
        {REGION_EMOJI[region]}
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-medium text-fd-foreground">
          {REGION_LABEL[region]}
        </span>
        <span className="text-xs text-fd-muted-foreground">
          {REGION_PORTAL_HOST[region]}
        </span>
      </span>
      <span className="ml-auto flex items-center gap-2">
        {note && (
          <span className="text-xs text-fd-muted-foreground">{note}</span>
        )}
        <ArrowRightIcon
          className="size-4 text-fd-muted-foreground transition-transform group-hover:translate-x-0.5"
          weight="bold"
        />
      </span>
    </a>
  );
}
