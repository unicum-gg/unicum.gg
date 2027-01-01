import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { SortDirection } from "@/components/tournaments/sort-state";
import type { TournamentTeam } from "./record";
import { compareTeams, TeamSortColumn, type TeamRow } from "./teams-sort";

const row = (title: string, chance: number | null): TeamRow => ({
  team: { title } as TournamentTeam,
  place: null,
  span: null,
  advanced: false,
  size: 7,
  rating: null,
  recent: null,
  winrate: null,
  forecast: chance === null ? null : { teamId: 1, chance, known: 7, players: 7 },
});

describe("sorting the teams by forecast", () => {
  const rows = [row("Bravo", 0.4), row("Alpha", null), row("Charlie", 0.7)];

  test("descending opens on the favourite, a team with no forecast last", () => {
    const sorted = [...rows].sort((a, b) =>
      compareTeams(a, b, { column: TeamSortColumn.Forecast, direction: SortDirection.Desc }),
    );
    assert.deepEqual(sorted.map((r) => r.team.title), ["Charlie", "Bravo", "Alpha"]);
  });

  test("ascending puts the team with no forecast first, below every figure", () => {
    const sorted = [...rows].sort((a, b) =>
      compareTeams(a, b, { column: TeamSortColumn.Forecast, direction: SortDirection.Asc }),
    );
    assert.deepEqual(sorted.map((r) => r.team.title), ["Alpha", "Bravo", "Charlie"]);
  });
});
