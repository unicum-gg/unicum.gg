"use client";

import { SignInIcon } from "@phosphor-icons/react";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { CtaCard } from "@/components/cta-card";
import { LoginButton } from "@/components/login-button";
import { usePathname } from "@/hooks/use-pathname";
import { useTranslation } from "@/hooks/use-translation";

/**
 * What a signed-out reader is offered on the clan finder and the clanless
 * board: the card asking them to sign in, above the general list. No preview
 * of a ranked table: the real table is right under it.
 */
export function RecruitmentOffer({ side }: { side: "finder" | "clanless" }) {
  const { t } = useTranslation("components/recruitment/offer");
  const pathname = usePathname();
  return (
    <div className="border-b border-fd-border p-4">
      <CtaCard
        heading={t(`${side}.heading`)}
        description={t(`${side}.description`)}
      >
        <LoginButton callbackURL={pathname}>
          <button type="button" className={buttonVariants({ variant: "primary" })}>
            <SignInIcon weight="bold" className="mr-2 size-4" />
            {t("sign-in")}
          </button>
        </LoginButton>
      </CtaCard>
      <p className="mt-3 text-center text-xs text-fd-muted-foreground">
        {t("password")}
      </p>
    </div>
  );
}
