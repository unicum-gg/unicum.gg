"use client";

import { type ReactElement, useSyncExternalStore } from "react";
import { LoginButton } from "@/components/login-button";
import { useSession } from "@/lib/auth-client";
import { ChatPackDialog } from "./pack-dialog";

type TriggerProps = {
  children: ReactElement;
  callbackURL: string;
};

const subscribeNever = () => () => {};

/**
 * Opens the usage pack dialog from anywhere on the site, not only from the
 * chat's usage bar. A pack is bought for an account, so a signed-out reader is
 * sent through the sign-in picker first and lands back on `callbackURL`.
 *
 * `children` is the trigger itself (a button or a link-styled button), passed
 * through `asChild` by both dialogs so each surface keeps its own styling.
 *
 * The server renders the bare trigger and the dialogs are attached once the
 * page has hydrated. Rendered on the server, the dialog's trigger came out of
 * the HTML missing entirely (no Radix dialog trigger on /support is in the
 * server HTML), so the button only appeared after React rebuilt the row with
 * a hydration error. The bare button matches on both sides, and nobody can
 * click it in the instant before the dialog is attached.
 */
export function ChatPackTrigger(props: TriggerProps) {
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  if (!hydrated) return props.children;
  return <SessionAwareTrigger {...props} />;
}

function SessionAwareTrigger({ children, callbackURL }: TriggerProps) {
  const { data: session, isPending } = useSession();
  if (!isPending && !session?.user) {
    return <LoginButton callbackURL={callbackURL}>{children}</LoginButton>;
  }
  return <ChatPackDialog>{children}</ChatPackDialog>;
}
