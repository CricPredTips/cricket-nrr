// cricket-nrr: net run rate (NRR) the way cricket tournament tables compute it, with no dependencies.
//
// NRR = (runs scored ÷ overs faced) − (runs conceded ÷ overs bowled), summed over a team's matches.
// Two rules that trip up most quick calculators:
//   1. Overs are written overs.balls: 19.4 means 19 overs and 4 balls, which is 19⅔ overs, not 19.4.
//   2. A side that is bowled out counts its FULL quota of overs (20 in a T20, 50 in an ODI), not the overs it lasted.
// Matches with no result are left out of NRR entirely. The same rules run the calculator at
// https://cricketprediction.com/tools/net-run-rate-calculator.

/** @param {unknown} x @param {string} name */
function nonNegative(x, name) {
  if (typeof x !== "number" || !Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number of 0 or more`);
  return x;
}

/**
 * Balls in an overs.balls figure: "19.4" or 19.4 -> 118. The part after the point is balls (0 to 5), never a decimal fraction.
 * @param {number | string} overs
 */
export function oversToBalls(overs) {
  const text = typeof overs === "number" ? String(overs) : String(overs ?? "").trim();
  const m = /^(\d+)(?:\.(\d))?$/.exec(text);
  if (!m) throw new RangeError(`overs must look like 20 or 19.4, got ${JSON.stringify(overs)}`);
  const balls = Number(m[2] ?? 0);
  if (balls > 5) throw new RangeError(`an over has 6 balls, so ${text} is not a valid overs figure`);
  return Number(m[1]) * 6 + balls;
}

/** Balls back to the overs.balls notation: 118 -> "19.4". @param {number} balls */
export function ballsToOvers(balls) {
  if (!Number.isInteger(balls) || balls < 0) throw new RangeError("balls must be a whole number of 0 or more");
  const rest = balls % 6;
  return rest ? `${(balls - rest) / 6}.${rest}` : `${balls / 6}`;
}

/**
 * The balls an innings counts for NRR: the quota if the side was bowled out, else the balls it actually faced.
 * @param {{ overs: number | string, allOut?: boolean, quota?: number }} innings  quota = overs per side (20, 50, ...)
 */
export function nrrBalls({ overs, allOut = false, quota }) {
  if (allOut) {
    if (typeof quota !== "number" || !Number.isFinite(quota) || quota <= 0) throw new RangeError("a bowled-out innings needs its quota of overs");
    return Math.round(quota * 6);
  }
  return oversToBalls(overs);
}

/**
 * @typedef {{ runs: number, overs: number | string, allOut?: boolean }} Innings
 * @typedef {{ batting: Innings, bowling: Innings, quota: number, noResult?: boolean }} Match
 *   batting = this team's innings; bowling = the opponent's innings against it; quota = overs per side in this match
 */

/**
 * A team's NRR over its matches. Rates are per over; nrr is rounded to three decimals the way tables print it.
 * @param {Match[]} matches
 * @returns {{ runsFor: number, oversFaced: string, runsAgainst: number, oversBowled: string, runRateFor: number, runRateAgainst: number, nrr: number, matches: number }}
 */
export function netRunRate(matches) {
  if (!Array.isArray(matches)) throw new TypeError("matches must be an array");
  let runsFor = 0, ballsFaced = 0, runsAgainst = 0, ballsBowled = 0, counted = 0;
  for (const m of matches) {
    if (m.noResult) continue;
    runsFor += nonNegative(m.batting.runs, "batting.runs");
    ballsFaced += nrrBalls({ ...m.batting, quota: m.quota });
    runsAgainst += nonNegative(m.bowling.runs, "bowling.runs");
    ballsBowled += nrrBalls({ ...m.bowling, quota: m.quota });
    counted++;
  }
  if (!counted) throw new RangeError("no completed matches: NRR needs at least one match with a result");
  if (!ballsFaced || !ballsBowled) throw new RangeError("overs faced and overs bowled must both be above 0");
  const runRateFor = (runsFor * 6) / ballsFaced;
  const runRateAgainst = (runsAgainst * 6) / ballsBowled;
  return {
    runsFor, oversFaced: ballsToOvers(ballsFaced), runsAgainst, oversBowled: ballsToOvers(ballsBowled),
    runRateFor, runRateAgainst, nrr: Math.round((runRateFor - runRateAgainst) * 1000) / 1000, matches: counted,
  };
}

/** NRR as tables print it: "+0.512", "-1.250", "0.000". @param {number} nrr */
export function formatNRR(nrr) {
  if (typeof nrr !== "number" || !Number.isFinite(nrr)) throw new RangeError("nrr must be a finite number");
  const r = Math.round(nrr * 1000) / 1000;
  return `${r > 0 ? "+" : r < 0 ? "-" : ""}${Math.abs(r).toFixed(3)}`;
}
