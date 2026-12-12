"use client";

import { InfoIcon } from "@phosphor-icons/react";
import {
  CHAT_FREE_MODELS,
  CHAT_MODEL_NAMES,
  CHAT_MODEL_SPECS,
  CHAT_SUPPORTER_MODELS,
  ChatModelChoice,
  chatModelCostFactor,
} from "@unicum.gg/shared";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTranslation } from "@/hooks/use-translation";

/**
 * Which model stands behind each of our names today. The names are ours and
 * stay put; the models behind them are picked by testing them on real
 * questions and change as better or cheaper ones come out, so this is where a
 * reader who wants to know finds out.
 */
export function ChatModelsInfo() {
  const { t } = useTranslation("components/chat/models-info");
  const free = CHAT_FREE_MODELS.map((id) => CHAT_MODEL_SPECS[id].label);
  const rows = [
    {
      name: CHAT_MODEL_NAMES.free,
      text: t("free", { model: free[0] ?? "", fallback: free.slice(1).join(", ") }),
    },
    {
      name: CHAT_MODEL_NAMES[ChatModelChoice.Standard],
      text: t("standard", {
        model: CHAT_MODEL_SPECS[CHAT_SUPPORTER_MODELS[ChatModelChoice.Standard]].label,
      }),
    },
    {
      name: CHAT_MODEL_NAMES[ChatModelChoice.Deep],
      text: t("deep", {
        model: CHAT_MODEL_SPECS[CHAT_SUPPORTER_MODELS[ChatModelChoice.Deep]].label,
        factor: chatModelCostFactor(ChatModelChoice.Deep),
      }),
    },
  ];
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={t("label")}
          className="flex size-7 items-center justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-muted/50 hover:text-fd-foreground"
        >
          <InfoIcon className="size-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" align="start" className="flex-col items-start gap-2 py-2.5">
        <p className="opacity-70">{t("intro")}</p>
        {rows.map((row) => (
          <p key={row.name}>
            <span className="font-semibold">{row.name}</span>{" "}
            <span className="opacity-70">{row.text}</span>
          </p>
        ))}
      </TooltipContent>
    </Tooltip>
  );
}
