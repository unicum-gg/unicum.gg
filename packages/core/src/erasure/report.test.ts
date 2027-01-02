import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { ErasureReason } from "@unicum.gg/shared/db/schema/account-erasures";
import { emptyReport, loginsToClose, reportLines } from "./report";

describe("reportLines", () => {
  test("says nothing on a tick that erased nothing and found nothing wrong", () => {
    const report = { ...emptyReport("eu"), asked: 50_000, candidates: 12 };
    assert.deepEqual(reportLines(report), []);
  });

  test("says what was erased, split by reason", () => {
    const report = emptyReport("eu");
    report.erased[ErasureReason.WargamingRequest] = 3;
    report.erased[ErasureReason.WipedUpstream] = 1_204;
    report.rows = 2_500_000;
    report.replays = 2;
    assert.deepEqual(reportLines(report), [
      "🧹 [erasure] eu: erased 1,207 account(s) (3 requested by Wargaming, 1,204 wiped upstream), 2,500,000 row(s), 2 replay(s).",
    ]);
  });

  test("counts a removal the cron had to finish under its own reason", () => {
    const report = emptyReport("eu");
    report.erased[ErasureReason.Objection] = 1;
    assert.match(reportLines(report)[0]!, /erased 1 account\(s\) \(1 removed by the player\)/);
  });

  test("names the signed-in accounts a person has to close", () => {
    const report = { ...emptyReport("na"), signedIn: ["na-1001"] };
    assert.match(reportLines(report)[0]!, /na-1001/);
  });

  test("raises the breaker with the figures that tripped it", () => {
    const report = { ...emptyReport("asia"), breaker: true, asked: 1_000, candidates: 400 };
    assert.match(reportLines(report)[0]!, /400 of 1,000/);
  });
});

describe("loginsToClose", () => {
  test("never asks to close the login of a player who removed their own profile", () => {
    const logins = loginsToClose("eu", ["eu-1", "eu-2"], [
      { accountId: 1, reason: ErasureReason.Objection },
      { accountId: 2, reason: ErasureReason.WargamingRequest },
    ]);
    assert.deepEqual(logins, ["eu-2"]);
  });
});

describe("reportLines on a failed batch", () => {
  test("says a batch failed, so a stuck realm is not silent", () => {
    const lines = reportLines({ ...emptyReport("na"), failed: "lock timeout" });
    assert.equal(lines.length, 1);
    assert.match(lines[0]!, /failed.*lock timeout/);
  });
});
