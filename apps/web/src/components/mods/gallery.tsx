"use client";

import { ArrowsOutSimpleIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { useCallback, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type GalleryShot = { src: string; width: number; height: number; caption: string };

/**
 * A mod's screenshots, one at a time.
 *
 * They used to be stacked, four or five full-width pictures in a row, which
 * made the page long and asked the reader to scroll past every one to reach
 * anything else. Here the strip under the picture says how many there are and
 * what each shows, the arrows (and the keyboard) step through them, and the
 * picture opens at full size, where the arrows keep working.
 *
 * The labels arrive translated from the page, which already holds the mod's
 * namespace, so this needs none of its own.
 */
export function ModGallery({
  shots,
  labels,
}: {
  shots: GalleryShot[];
  labels: { previous: string; next: string; enlarge: string };
}) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const count = shots.length;
  const step = useCallback((by: number) => setIndex((i) => (i + by + count) % count), [count]);
  const shot = shots[index];

  if (!shot) return null;
  const many = count > 1;

  const arrows = (className?: string) =>
    many && (
      <>
        <ArrowButton label={labels.previous} onClick={() => step(-1)} className={cn("left-2", className)}>
          <CaretLeftIcon weight="bold" className="size-5" />
        </ArrowButton>
        <ArrowButton label={labels.next} onClick={() => step(1)} className={cn("right-2", className)}>
          <CaretRightIcon weight="bold" className="size-5" />
        </ArrowButton>
      </>
    );

  return (
    // React carries a key press out of the dialog's portal to this element,
    // so one handler steps through the pictures both inline and enlarged.
    <div
      className="space-y-3"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
    >
      <figure className="space-y-2">
        <div className="group relative overflow-hidden rounded-md border border-fd-border bg-fd-muted">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={labels.enlarge}
            className="block w-full cursor-zoom-in"
          >
            <Track index={index}>
              {shots.map((item, i) => (
                <Image
                  key={item.src}
                  src={item.src}
                  alt={item.caption}
                  width={item.width}
                  height={item.height}
                  sizes="(min-width: 1280px) 1200px, 100vw"
                  priority={i === 0}
                  // Every slide is already in place beside the current one, so
                  // the next must be loaded before it slides in, not after.
                  loading={i === 0 ? undefined : "eager"}
                  aria-hidden={i !== index}
                  className="w-full shrink-0"
                />
              ))}
            </Track>
          </button>
          <span className="pointer-events-none absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100">
            <ArrowsOutSimpleIcon className="size-4" />
          </span>
          {arrows("opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100")}
        </div>
        <figcaption className="flex items-baseline justify-between gap-4 text-sm text-fd-muted-foreground">
          <span key={shot.src} className="animate-in fade-in-0 duration-500">
            {shot.caption}
          </span>
          {many && (
            <span className="shrink-0 tabular-nums">
              {index + 1} / {count}
            </span>
          )}
        </figcaption>
      </figure>

      {many && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {shots.map((item, i) => (
            <button
              key={item.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={item.caption}
              aria-current={i === index}
              className={cn(
                "overflow-hidden rounded-md border transition-[border-color,opacity] duration-300",
                i === index
                  ? "border-fd-primary"
                  : "border-fd-border opacity-60 hover:opacity-100",
              )}
            >
              <Image
                src={item.src}
                alt=""
                width={item.width}
                height={item.height}
                sizes="20vw"
                className="aspect-video w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        {/* The whole screen, black, the picture fitted to it: the hub's shots
            are over twice as wide as tall, so anything less than the full
            viewport drew them smaller than the page already did. */}
        <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 rounded-none border-0 bg-black p-0 sm:max-w-none">
          <DialogTitle className="px-4 pt-3 pr-14 pb-2 text-sm font-normal text-white/70">
            {shot.caption}
            {many && <span className="ms-2 tabular-nums">{index + 1} / {count}</span>}
          </DialogTitle>
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <Track index={index} className="h-full">
              {shots.map((item, i) => (
                <div key={item.src} className="relative h-full w-full shrink-0" aria-hidden={i !== index}>
                  <Image src={item.src} alt={item.caption} fill sizes="100vw" className="object-contain" />
                </div>
              ))}
            </Track>
            {arrows()}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * The slides side by side, moved as one, so changing picture slides rather
 * than swaps. Kept short and eased out, the way the site's other transitions
 * are, and left still for a reader who asked for reduced motion.
 */
function Track({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex transition-transform duration-500 ease-out motion-reduce:transition-none",
        className,
      )}
      style={{ transform: `translateX(-${index * 100}%)` }}
    >
      {children}
    </div>
  );
}

function ArrowButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75",
        className,
      )}
    >
      {children}
    </button>
  );
}
