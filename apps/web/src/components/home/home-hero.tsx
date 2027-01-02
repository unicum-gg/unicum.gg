"use client";

import { HeroVideo } from "@/components/home/hero-video";
import { SearchBarTrigger } from "@/components/search/trigger";
import APP from "@/constants/app";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";

/**
 * The decorative video hero shown when nobody tracked is streaming, or when the
 * visitor has hidden the live-streamers rail. When `onShowStreams` is provided
 * (i.e. streams exist but are hidden), a small pill lets them bring the rail
 * back.
 */
export function HomeHero({
  onShowStreams,
  streamingCount = 0,
}: {
  onShowStreams?: () => void;
  streamingCount?: number;
}) {
  const { t } = useTranslation("components/home/home-hero");

  return (
    <div
      className={`relative aspect-16/10 ${styles.borderX} flex w-full select-none items-center justify-center overflow-hidden sm:aspect-5/2 md:aspect-auto md:h-64 ${styles.screenLines}`}
    >
      <HeroVideo />
      <div className="absolute inset-0 bg-black/40" />
      <div className="absolute inset-0 dot-pattern opacity-20" />
      {onShowStreams ? (
        <button
          type="button"
          onClick={onShowStreams}
          className="absolute right-3 top-3 z-20 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-black/50 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/70"
        >
          <span className="text-[#eb0400]">●</span>
          {t("streaming", { count: streamingCount })}
        </button>
      ) : null}
      <div className="relative z-10 w-full space-y-4 px-4 text-center sm:space-y-6 sm:px-6">
        <h1 className="text-2xl font-bold text-white sm:text-4xl md:text-6xl">
          {APP.NAME}
        </h1>
        <p className="mx-auto max-w-2xl text-base text-white/90 sm:text-lg md:text-xl">
          {t("tagline")}
        </p>
        {/* A phone only: from `sm` up the navbar carries this same bar, and
            two of them stacked a few hundred pixels apart read as a mistake.
            On a phone the navbar shrinks it to a bare magnifier, which says
            nothing about what the dialog finds. */}
        <SearchBarTrigger className="mx-auto flex w-full max-w-md rounded-full border-white/20 bg-black/50 py-2.5 text-white/80 backdrop-blur-sm hover:bg-black/70 hover:text-white sm:hidden" />
      </div>
    </div>
  );
}
