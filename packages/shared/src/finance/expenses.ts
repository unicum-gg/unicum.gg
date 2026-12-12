// What running unicum.gg actually costs, in the currency it is actually billed
// in. Every amount here is a euro figure straight off an invoice, never a
// pre-converted one — see `currency.ts` for why.
//
// Two things drive the shape of this module, and both are about the cumulative
// total being money that really left the account rather than an average.
//
// Recurring lines are **dated**. A hosting bill is not one number: the site
// started on a small Contabo box and has moved three times since, so charging
// today's rate against every day since launch would invent money that was
// never spent.
// Closing a line and opening the next one is also how the next migration gets
// recorded, without touching the maths.
//
// Recurring lines are also **charged in whole cycles**, never prorated. These
// contracts are prepaid: you are billed the day you subscribe and then on each
// anniversary, so a VPS dropped after eight days still cost a full month, and a
// domain bought for a year cost the whole year on day one. Spreading either
// over the days it was used would under-report what has actually been paid.
//
// The ledger has three parts because they answer different questions. Lines
// billed today are the run-rate ("what does it cost to keep this alive"). Past
// lines and one-offs are money already gone. Only the first feeds the annual
// cost shown on /coverage; all three feed the cumulative "spent since launch"
// the funding bar measures supporters against.

/** unicum.gg went live on this day: the anchor for how long it has run at a
 * loss and the cumulative bill the community is helping recoup. */
export const PROJECT_START = new Date("2026-05-28T00:00:00Z");

const MS_PER_DAY = 86_400_000;

/** A cost billed on a repeating cycle. `to` is null while still being billed. */
export type Expense = {
  label: string;
  /** What a single charge costs. This is the primitive: it is the amount on
   * the invoice, and the cumulative counts these, not fractions of them. */
  eurPerCharge: number;
  /** Charges in a year: 12 monthly, 1 yearly. Kept as a plain number rather
   * than an enum so the wire shape needs no cast on the way through the SDK. */
  chargesPerYear: number;
  /** The line as a yearly cost, which is how the breakdown reads. */
  eurAnnual: number;
  /** The line as a monthly cost, which is how the run-rate reads. */
  eurMonthly: number;
  /** ISO calendar date (`YYYY-MM-DD`) of the first charge. */
  from: string;
  /** ISO calendar date it stopped, or null while still billed. */
  to: string | null;
  note?: string;
};

/** Money spent once, on a date. Counts toward the cumulative spend, never
 * toward the monthly run-rate. */
export type OneOffExpense = {
  label: string;
  eur: number;
  /** ISO calendar date (`YYYY-MM-DD`) the money left the account. */
  incurredAt: string;
  note?: string;
};

export type ExpenseLedger = {
  /** Billed today: the "estimated annual cost" headline and the run-rate. */
  recurring: Expense[];
  /** No longer billed, kept because it is still part of what the site cost. */
  past: Expense[];
  oneOff: OneOffExpense[];
  totalAnnualEur: number;
  totalOneOffEur: number;
};

const LAUNCH_DATE = PROJECT_START.toISOString().slice(0, 10);

type ExpenseInput = {
  label: string;
  eur: number;
  from?: string;
  to?: string;
  note?: string;
};

function expense(input: ExpenseInput, chargesPerYear: number): Expense {
  const eurAnnual = input.eur * chargesPerYear;
  return {
    label: input.label,
    eurPerCharge: input.eur,
    chargesPerYear,
    eurAnnual,
    eurMonthly: eurAnnual / 12,
    from: input.from ?? LAUNCH_DATE,
    to: input.to ?? null,
    note: input.note,
  };
}

/** A line billed every month, `eur` per charge. */
const monthly = (input: ExpenseInput) => expense(input, 12);
/** A line billed once a year, `eur` per charge. */
const yearly = (input: ExpenseInput) => expense(input, 1);

// Every machine the site has run on, in order. The dates are the days the
// switch was made; a closed line is never edited again, it is what was paid.
const HOSTING: Expense[] = [
  monthly({
    label: "VPS hosting",
    eur: 8.49,
    to: "2026-06-05",
    note: "Contabo Cloud VPS 10, 6 vCPU / 12 GB RAM",
  }),
  monthly({
    label: "VPS hosting",
    eur: 11.99,
    from: "2026-06-05",
    to: "2026-06-21",
    note: "OVH VPS-2, 6 vCPU / 12 GB RAM / 100 GB NVMe",
  }),
  monthly({
    label: "VPS hosting",
    // EUR 23.49 excl. VAT + 20% VAT, monthly no-commit billing.
    eur: 28.19,
    from: "2026-06-21",
    to: "2026-08-30",
    note: "OVH VPS-4, 8 vCPU / 24 GB RAM / 200 GB NVMe",
  }),
  monthly({
    label: "VPS hosting",
    // The rate below, less the EUR 5 credit netcup gives a newsletter
    // subscriber on a first order. Invoice nc-5519595 settled this month at
    // EUR 42.32, so charging the standing rate for it would invent six euros
    // that were never paid.
    eur: 42.32,
    from: "2026-08-29",
    to: "2026-09-29",
    note: "netcup RS 4000 G12, first month less the welcome credit",
  }),
  monthly({
    label: "VPS hosting",
    // EUR 39.77 for the machine and EUR 0.50 for the IPv4 it comes with, excl.
    // VAT, + 20% VAT. Billed monthly with no commitment, on the 29th.
    eur: 48.32,
    from: "2026-09-29",
    note: "netcup RS 4000 G12, 12 vCPU / 32 GB RAM / 1 TB NVMe",
  }),
];

/** One additional IPv4 at the current host, for a year at a time. Each extra
 * egress IP buys its own G-Core per-IP rate budget, so Wargaming traffic can
 * spread across them. The OVH rate this replaced is recorded on the closed line
 * below rather than here.
 *
 * netcup quotes EUR 1.68 excl. VAT a month and then bills twelve of them up
 * front on a twelve-month minimum term: invoice nc-5600209 charges `12 x 1.68`
 * for 31.08.2026 to 31.08.2027, and the next invoice has nothing queued for
 * this line. So it is a yearly line for the same reason the domain is one.
 * Read as monthly it reported EUR 4.04 paid where EUR 24.19 had actually
 * left the account, and it would have understated the line for a year. */
const EGRESS_IP_EUR_YEARLY = 24.19;
/** The day the current host's additional address started being billed, and
 * therefore the anniversary each later charge lands on. */
const EGRESS_IPS_FROM = "2026-08-31";

// Egress-IP periods already paid for, closed and priced at the rate that was
// actually billed at the time. These are recorded rather than derived for the
// reason `buildExpenseLedger` explains: the live count only describes today, so
// leaving history to it means every change silently reprices the past. The
// OVH period ended with the move, and the machine it moved to runs on the one
// address that comes with it, so there is no open line to succeed it yet.
const EGRESS_IP_HISTORY: readonly Expense[] = [
  monthly({
    label: "Egress IPs",
    // EUR 1.99 excl. VAT + 20% VAT, one additional OVH IPv4.
    eur: 2.39,
    // Multi-IP egress went in with commits `dc6428a` through `de183f3`, all
    // within four hours of each other. Before that the site ran on the single
    // address that came with the VPS, so nothing is charged against the
    // earlier weeks.
    from: "2026-07-17",
    to: "2026-08-30",
    note: "1 additional OVH IPv4 for multi-IP Wargaming throughput",
  }),
];

// The weekly changelog digest was written on a personal OpenAI account until
// 2026-12-12 and is absent for that stretch; it now runs on the CheaperInference
// wallet below, like the translations and the AI assistant, so its cost is in
// the "AI inference" lines from then on.

/** Every one-off already paid for out of pocket. Append-only: a line removed
 * here silently rewrites how much the site is said to have cost. */
const ONE_OFF_EXPENSES: readonly OneOffExpense[] = [
  {
    label: "Marketing",
    eur: 24.72,
    incurredAt: "2026-08-16",
    note: "Getting the site in front of World of Tanks players",
  },
  // The AI inference wallet (CheaperInference), prepaid in dollars and
  // recorded here in euros at the ECB rate of the day it was charged, since
  // the invoices are in dollars. What it pays for: the workflow that writes the
  // other 35 languages of the site, and, from 2026-12, the AI assistant (whose
  // paid usage is itself drawn from supporters' own credit).
  {
    label: "AI inference",
    eur: 4.29,
    incurredAt: "2026-09-09",
    note: "The AI that writes the site in 35 languages, and the AI assistant: $5 top-up, invoice CI-20260909-100422",
  },
  {
    label: "Egress IPs",
    // Charged once, when the address was added, and not again on renewal, so
    // it belongs here rather than in the yearly line above. EUR 4.20 excl. VAT
    // on invoice nc-5600209, which netcup dated to its own billing day rather
    // than to the day the address started.
    eur: 5.04,
    incurredAt: "2026-09-18",
    note: "netcup set-up fee for the additional IPv4",
  },
  {
    label: "AI inference",
    eur: 4.4,
    incurredAt: "2026-09-24",
    note: "The AI that writes the site in 35 languages, and the AI assistant: $5 top-up, invoice CI-20260924-180359",
  },
  // The two lines below are recorded as what the money bought rather than as
  // who received it, like the one above them. A supporter is asked to cover a
  // total, which these are part of, and the counterparty to a private
  // arrangement never agreed to be named on a public page.
  {
    label: "Marketing",
    eur: 35,
    incurredAt: "2026-10-02",
    note: "Getting the site in front of World of Tanks players",
  },
  {
    label: "Marketing",
    eur: 75,
    incurredAt: "2026-11-03",
    note: "Getting the site in front of World of Tanks players",
  },
  // From here on, one line a month rather than one per payment, dated at the
  // end of the month it covers. A line dated the day something starts running
  // pairs itself with that thing whatever the label says, and the amounts are
  // the half that is not already public. A month's total matches none of them.
  {
    label: "Marketing",
    eur: 346.46,
    incurredAt: "2026-11-29",
    note: "Getting the site in front of World of Tanks players",
  },
  {
    label: "AI inference",
    eur: 22.95,
    incurredAt: "2026-11-30",
    note: "The AI that writes the site in 35 languages, and the AI assistant: $25 top-up, invoice CI-20261130-275056",
  },
];

/**
 * The full ledger. `additionalEgressIps` is passed in rather than read here so
 * this module stays client-safe: the count comes from server-only env on the
 * API side (`WG_EGRESS_*`), so the cost tracks reality as IPs are added or
 * dropped instead of being maintained by hand.
 *
 * That live count now prices only the OPEN line, never the past. It used to
 * price the whole multi-IP period, and on 2026-08-30 that cost the ledger its
 * history: cutting `WG_EGRESS_*` back to a single entry during the move took
 * the count to zero, and the two charges already paid in July and August
 * vanished from the cumulative. A ledger that revises what was spent is not a
 * ledger, so paid periods live in `EGRESS_IP_HISTORY` as closed lines and the
 * count below only ever opens the current one. When IPs are added, this line
 * appears from `EGRESS_IPS_FROM`; when they are dropped, close it there and
 * append it to the history, exactly like a hosting move.
 */
export function buildExpenseLedger(additionalEgressIps: number): ExpenseLedger {
  const lines: Expense[] = [
    ...HOSTING,
    yearly({
      label: "Domain",
      eur: 47.78,
      note: "unicum.gg, billed yearly",
    }),
    ...EGRESS_IP_HISTORY,
    ...(additionalEgressIps > 0
      ? [
          yearly({
            label: "Egress IPs",
            eur: additionalEgressIps * EGRESS_IP_EUR_YEARLY,
            from: EGRESS_IPS_FROM,
            note: `${additionalEgressIps} additional IPv4 for multi-IP Wargaming throughput`,
          }),
        ]
      : []),
    monthly({
      label: "CDN, SSL, deploys",
      eur: 0,
      note: "Cloudflare free tier + Let's Encrypt + self-hosted Coolify",
    }),
  ];
  const recurring = lines.filter((line) => line.to === null);
  const oneOff = [...ONE_OFF_EXPENSES];
  return {
    recurring,
    past: lines.filter((line) => line.to !== null),
    oneOff,
    totalAnnualEur: recurring.reduce((sum, line) => sum + line.eurAnnual, 0),
    totalOneOffEur: oneOff.reduce((sum, line) => sum + line.eur, 0),
  };
}

/** Days the site has been running, floored, never below 1. */
export function daysSinceLaunch(nowMs: number): number {
  return Math.max(1, Math.floor((nowMs - PROJECT_START.getTime()) / MS_PER_DAY));
}

/** Sanity bound on the anniversary walk below, so a mistyped `from` can never
 * spin: a century of monthly charges. */
const MAX_CHARGES = 1200;

/**
 * How many times a line has actually been charged by `nowMs`. Subscriptions are
 * prepaid, so the first charge lands on `from` and the rest on each anniversary
 * — a line cancelled a week in still cost one full charge. Walks calendar
 * months rather than averaging day counts, so the anniversaries stay on their
 * real dates however long the line runs.
 */
export function chargesSoFar(line: Expense, nowMs: number): number {
  const endMs = Math.min(
    line.to ? Date.parse(`${line.to}T00:00:00Z`) : nowMs,
    nowMs,
  );
  const cursor = new Date(`${line.from}T00:00:00Z`);
  const monthsPerCycle = 12 / line.chargesPerYear;
  let count = 0;
  while (cursor.getTime() < endMs && count < MAX_CHARGES) {
    count++;
    cursor.setUTCMonth(cursor.getUTCMonth() + monthsPerCycle);
  }
  return count;
}

/**
 * Everything spent since launch: every charge that has actually been taken,
 * plus every one-off already incurred. Lines and one-offs dated in the future
 * are excluded, so either can be added ahead of the money leaving.
 */
export function spentSinceLaunchEur(
  ledger: ExpenseLedger,
  nowMs: number,
): number {
  const recurring = [...ledger.recurring, ...ledger.past].reduce(
    (sum, line) => sum + line.eurPerCharge * chargesSoFar(line, nowMs),
    0,
  );
  const oneOff = ledger.oneOff.reduce(
    (sum, line) => (Date.parse(line.incurredAt) <= nowMs ? sum + line.eur : sum),
    0,
  );
  return recurring + oneOff;
}

export type FundingProgress = {
  daysRunning: number;
  /** Cumulative spend since launch (EUR): the funding bar's target. */
  goalEur: number;
  /** Share of that total covered by supporters, 0-100 (integer). */
  pct: number;
};

/**
 * Cumulative funding progress: total received measured against the total spent
 * since launch (a target that steps up on each billing date). `nowMs` is passed
 * in so callers decide the clock (server request time vs client render time).
 */
export function fundingProgress(
  ledger: ExpenseLedger,
  receivedEur: number,
  nowMs: number,
): FundingProgress {
  const goalEur = spentSinceLaunchEur(ledger, nowMs);
  const pct =
    goalEur > 0
      ? Math.max(0, Math.min(100, Math.round((receivedEur / goalEur) * 100)))
      : 0;
  return { daysRunning: daysSinceLaunch(nowMs), goalEur, pct };
}
