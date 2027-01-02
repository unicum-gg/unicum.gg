"use client";

import { TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { Interpolate } from "@/components/interpolate";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import APP from "@/constants/app";
import { useTranslation } from "@/hooks/use-translation";
import { useAccount, type AccountState } from "@/hooks/use-account";
import { useSession } from "@/lib/auth-client";
import { confirmsRemoval, removalAvailable } from "@/services/account/profile-removal";
import { SettingsRow } from "./settings-row";

/** The route that removes the profile (POST) and shows it again (DELETE). */
const PROFILE_KEY = "/api/account/profile";

/**
 * "Remove my profile": the player's right to object, exercised from the
 * settings (see `/api/account/profile`).
 *
 * Plain to find, at the foot of the privacy section where a reader looking for
 * it will look, and deliberately slowed by one honest step: the dialog says
 * what removing does and does not do BEFORE it asks for anything, because the
 * two things players get wrong about it are that it hides them everywhere
 * (their statistics stay public at Wargaming and on every other site) and that
 * it can be undone whole (the history here is deleted). The player then types
 * their nickname, the usual guard on an action that cannot be taken back.
 * Nothing beyond that: a removal the site makes hard to find or to finish is
 * one the GDPR says we must make easy (art. 12(2)), and a player who gives up
 * on the button writes to us instead.
 */
export function SettingsProfileRemoval() {
  const { t } = useTranslation("components/account/settings");
  const { data: state, mutate } = useAccount();
  const { data: session } = useSession();
  const nickname = session?.user?.name ?? "";
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  if (!state?.wargaming || !removalAvailable(state.wargaming.region)) return null;

  const setRemoved = (profileRemoved: boolean) =>
    void mutate(
      (prev: AccountState | undefined) => (prev ? { ...prev, profileRemoved } : prev),
      { revalidate: false },
    );

  const remove = () => {
    setBusy(true);
    fetch(PROFILE_KEY, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: typed }),
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        setRemoved(true);
        setOpen(false);
        setTyped("");
        toast.success(t("remove-profile-done"));
      })
      .catch(() => toast.error(t("could-not-save")))
      .finally(() => setBusy(false));
  };

  const restore = () => {
    setBusy(true);
    fetch(PROFILE_KEY, { method: "DELETE" })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        setRemoved(false);
        toast.success(t("restore-profile-done"));
      })
      .catch(() => toast.error(t("could-not-save")))
      .finally(() => setBusy(false));
  };

  if (state.profileRemoved) {
    return (
      <SettingsRow label={t("profile-removed")} description={t("profile-removed-description")}>
        <Button variant="outline" size="sm" onClick={restore} disabled={busy}>
          {t("restore-profile")}
        </Button>
      </SettingsRow>
    );
  }

  const points = ["elsewhere", "history", "project", "game"] as const;

  return (
    <>
      <SettingsRow label={t("remove-profile")} description={t("remove-profile-description")}>
        <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
          <TrashIcon className="size-4" weight="bold" />
          {t("remove-profile-button")}
        </Button>
      </SettingsRow>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setTyped("");
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("remove-profile-title")}</DialogTitle>
            <DialogDescription>{t("remove-profile-intro")}</DialogDescription>
          </DialogHeader>

          <ul className="flex flex-col gap-3 text-sm">
            {points.map((point) => (
              <li key={point}>
                <p className="font-medium text-fd-foreground">
                  {t(`remove-profile-${point}-title`)}
                </p>
                <p className="mt-0.5 text-fd-muted-foreground">
                  <Interpolate
                    template={t(`remove-profile-${point}`)}
                    values={{
                      email: (
                        <a
                          href={`mailto:${APP.CONTACT.EMAIL}`}
                          className="text-fd-foreground underline underline-offset-2"
                        >
                          {APP.CONTACT.EMAIL}
                        </a>
                      ),
                    }}
                  />
                </p>
              </li>
            ))}
          </ul>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-fd-muted-foreground">
              <Interpolate
                template={t("remove-profile-confirm-label")}
                values={{
                  nickname: <span className="font-semibold text-fd-foreground">{nickname}</span>,
                }}
              />
            </span>
            <Input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </label>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("remove-profile-cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={remove}
              disabled={busy || !confirmsRemoval(typed, nickname)}
            >
              {t("remove-profile-confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
