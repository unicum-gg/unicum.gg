"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { ChatStage } from "./shell";

/** One turn's outline: the sender's mark and name, then lines of text. */
function TurnSkeleton({ lines, assistant }: { lines: string[]; assistant: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        {assistant ? (
          // The site's own mark stays itself: only what is still unknown pulses.
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/icon.svg" alt="" className="size-5 opacity-60" />
        ) : (
          <Skeleton className="size-5 rounded-full" />
        )}
        <Skeleton className="h-3.5 w-24" />
      </div>
      <div className="flex flex-col gap-2 pl-7">
        {assistant && (
          <div className="flex gap-1.5">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-6 w-20" />
          </div>
        )}
        {lines.map((width, i) => (
          <Skeleton key={i} className="h-3.5" style={{ width }} />
        ))}
      </div>
    </div>
  );
}

/**
 * A stored conversation on its way, drawn as the page it is about to become:
 * a question, an answer under its sources, and the input on the bottom edge,
 * so nothing moves when the real text replaces it.
 */
export function ChatConversationSkeleton() {
  return (
    <ChatStage
      empty={false}
      thread={
        <>
          <TurnSkeleton assistant={false} lines={["55%"]} />
          <TurnSkeleton assistant lines={["92%", "86%", "74%", "40%"]} />
          <TurnSkeleton assistant={false} lines={["38%"]} />
          <TurnSkeleton assistant lines={["88%", "64%"]} />
        </>
      }
      composer={<div className="h-[88px] rounded-lg border border-fd-border bg-fd-card" />}
    />
  );
}
