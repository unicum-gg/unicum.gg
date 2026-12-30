import { DEFAULT_TANKS_BOARD_SORT, isTanksBoardSort } from "@unicum.gg/shared/constants/tanks-board";

export type TanksBoardParams = {
  limit: number;
  sort: string;
  lang: string | null;
  strict: boolean;
};

/**
 * What a request to the tanks board asks for, pulled out of the handler so
 * the decisions are tested: the limit clamped to the API's ceiling (a zero, a
 * negative or a word falls back to the default), an unrecognised sort ranked
 * by the total rather than refused, and `strict` true only when spelled so.
 */
export function parseTanksBoardParams(
  params: URLSearchParams,
  { maxLimit, defaultLimit }: { maxLimit: number; defaultLimit: number },
): TanksBoardParams {
  const limit = Math.max(
    1,
    Math.min(maxLimit, Math.floor(Number(params.get("limit"))) || defaultLimit),
  );
  const sortParam = params.get("sort") ?? "";
  return {
    limit,
    sort: isTanksBoardSort(sortParam) ? sortParam : DEFAULT_TANKS_BOARD_SORT,
    lang: params.get("lang") || null,
    strict: params.get("strict") === "true",
  };
}
