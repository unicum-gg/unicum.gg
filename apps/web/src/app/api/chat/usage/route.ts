import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { CHAT_MODEL_SPECS, ChatTier, microsToDisplayTokens } from "@unicum.gg/shared";
import { auth } from "@unicum.gg/core/auth";
import { chatKey } from "@unicum.gg/core/chat/provider";
import { chatCreditBalance } from "@unicum.gg/core/chat/credits";
import { availableFreeModels } from "@unicum.gg/core/chat/models";
import { freeQuota } from "@unicum.gg/core/chat/usage";
import { isSupporter } from "@unicum.gg/core/subscription";

export const dynamic = "force-dynamic";

/**
 * What the chat page shows above the input: the free quota, the paid credit
 * (as displayed tokens, see `CHAT_DISPLAY_USD_PER_MILLION_TOKENS`), and which
 * tiers can answer right now.
 */
export async function GET(): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  }
  const uid = session.user.id;
  const [quota, credit, supporter, freeModels] = await Promise.all([
    freeQuota(uid),
    chatCreditBalance(uid),
    isSupporter(uid),
    availableFreeModels(),
  ]);
  return NextResponse.json(
    {
      free: {
        available: Boolean(chatKey(ChatTier.Free)) && freeModels.length > 0,
        usedMonth: quota.usedMonth,
        usedDay: quota.usedDay,
        limitMonth: quota.limitMonth,
        limitDay: quota.limitDay,
        resetsAt: quota.resetsAt.toISOString(),
        /** The provider of the model that would answer logs prompts. */
        logsPrompts: freeModels[0] !== undefined && CHAT_MODEL_SPECS[freeModels[0]].logsPrompts,
      },
      paid: {
        available: Boolean(chatKey(ChatTier.Supporter)),
        tokens: microsToDisplayTokens(credit.micros),
        /** The month's allowance: lapses at `monthlyResetsAt`, with nothing
         * carried over into the next one. */
        monthlyTokens: microsToDisplayTokens(credit.monthlyMicros),
        monthlyGrantedTokens: microsToDisplayTokens(credit.monthlyGrantedMicros),
        monthlyResetsAt: credit.monthlyExpiry?.toISOString() ?? null,
        /** Packs, spent once the month's allowance is gone. */
        packTokens: microsToDisplayTokens(credit.packMicros),
        packExpiresAt: credit.packExpiry?.toISOString() ?? null,
        supporter,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
