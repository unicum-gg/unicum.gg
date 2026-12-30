// Which models answer the chat, chosen by a measured bench (ten real questions
// in three languages, every answer checked against the API): the free ones that
// answered right and fast enough, and the paid one that was both right and
// honest about what the data did not say. Two of the cheaper paid models
// invented figures (a clan Elo eight times the real one, a top-five of clans
// that were not on the board) and are not here for that reason.

/** The models the chat can call, by their CheaperInference ids. */
export enum ChatModel {
  /** Meta, zero-priced, served on zero-data-retention routes. The free tier's
   * first choice: right on every benchmark question it answered. */
  MuseEmber = "muse-ember-1.1",
  /** An anonymous ("stealth") model the provider serves at zero while it is
   * tested, so its prompts may be kept, and the page says so. Benched on
   * 2026-12-16 when Muse Ember left the free list overnight: right on all ten
   * questions, every rating tagged, every answer finished. */
  GlyphCluster = "glyph-cluster",
  /** NVIDIA's free trial endpoint, its prompts logged by NVIDIA. No longer
   * offered (see `CHAT_FREE_MODELS`), kept so the usage rows it answered still
   * name a model. */
  NemotronLightningFree = "nemotron-3.5-lightning-free",
  /** The supporters' default. */
  ClaudeHaiku = "claude-haiku-5.5",
  /** The supporters' "deep analysis" choice. */
  ClaudeSonnet = "claude-sonnet-5.5",
}

/** What a supporter picks between. The free tier has no choice. */
export enum ChatModelChoice {
  Standard = "standard",
  Deep = "deep",
}

export function isChatModelChoice(value: unknown): value is ChatModelChoice {
  return (Object.values(ChatModelChoice) as unknown[]).includes(value);
}

export type ChatModelSpec = {
  id: ChatModel;
  /** Who makes it and what it is called, for the page that says which model
   * stands behind each of our names. */
  label: string;
  /** List price per million tokens, USD. The provider never bills above it,
   * so it is what a request's worst case is reserved at. Zero for a free
   * model. */
  listInputPerMillion: number;
  listOutputPerMillion: number;
  /** Whether requests are sent with `zdr: true` (no retention, no training). */
  zdr: boolean;
  /** Whether the provider logs prompts (said on the page before sending). */
  logsPrompts: boolean;
  /** Whether the model can search and read the web (its provider's own
   * search, billed per search, so only offered where usage is paid for). */
  web: boolean;
};

export const CHAT_MODEL_SPECS: Record<ChatModel, ChatModelSpec> = {
  [ChatModel.MuseEmber]: {
    id: ChatModel.MuseEmber,
    label: "Meta Muse Ember 1.1",
    listInputPerMillion: 0,
    listOutputPerMillion: 0,
    zdr: true,
    logsPrompts: false,
    web: false,
  },
  [ChatModel.GlyphCluster]: {
    id: ChatModel.GlyphCluster,
    label: "Glyph Cluster (an anonymous model under test)",
    listInputPerMillion: 0,
    listOutputPerMillion: 0,
    zdr: false,
    logsPrompts: true,
    web: false,
  },
  [ChatModel.NemotronLightningFree]: {
    id: ChatModel.NemotronLightningFree,
    label: "NVIDIA Nemotron 3.5 Lightning",
    listInputPerMillion: 0,
    listOutputPerMillion: 0,
    zdr: false,
    logsPrompts: true,
    web: false,
  },
  [ChatModel.ClaudeHaiku]: {
    id: ChatModel.ClaudeHaiku,
    label: "Anthropic Claude Haiku 5.5",
    listInputPerMillion: 0.1,
    listOutputPerMillion: 0.5,
    zdr: true,
    logsPrompts: false,
    web: true,
  },
  [ChatModel.ClaudeSonnet]: {
    id: ChatModel.ClaudeSonnet,
    label: "Anthropic Claude Sonnet 5.5",
    listInputPerMillion: 2,
    listOutputPerMillion: 10,
    zdr: true,
    logsPrompts: false,
    web: true,
  },
};

/**
 * The free tier's models, in the order they are tried.
 *
 * Nemotron was the last resort and was taken out on 2026-12-30: it answered
 * one free request in 59 that week and that one was wrong, a WN8 effect
 * presented as WTR, and on a bench of the week's real questions it still
 * invented figures and skipped the glossary with the corrected prompt. A
 * paused free tier says so; a wrong answer says nothing.
 */
export const CHAT_FREE_MODELS: readonly ChatModel[] = [
  ChatModel.MuseEmber,
  ChatModel.GlyphCluster,
];

/** The model a supporter's choice resolves to. */
export const CHAT_SUPPORTER_MODELS: Record<ChatModelChoice, ChatModel> = {
  [ChatModelChoice.Standard]: ChatModel.ClaudeHaiku,
  [ChatModelChoice.Deep]: ChatModel.ClaudeSonnet,
};

/** How many times faster a choice consumes the displayed quota than the
 * standard one, from list prices. Rounded for the picker's label. */
export function chatModelCostFactor(choice: ChatModelChoice): number {
  const base = CHAT_MODEL_SPECS[CHAT_SUPPORTER_MODELS[ChatModelChoice.Standard]];
  const picked = CHAT_MODEL_SPECS[CHAT_SUPPORTER_MODELS[choice]];
  return Math.round(picked.listInputPerMillion / base.listInputPerMillion);
}

/**
 * What the reader is offered: one of our own names per choice, from a tank's
 * crew, the most capable last. The name stays when the model behind it
 * changes, which it will as models come and go; the page says which model each
 * one is today. Proper nouns, so never translated.
 */
export const CHAT_MODEL_NAMES = {
  free: "Scout",
  [ChatModelChoice.Standard]: "Gunner",
  [ChatModelChoice.Deep]: "Commander",
} as const;
