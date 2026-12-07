import test from "node:test";
import assert from "node:assert/strict";
import { oversToBalls, ballsToOvers, nrrBalls, netRunRate, formatNRR } from "../src/index.js";

test("overs.balls is balls, not a decimal", () => {
  assert.equal(oversToBalls("19.4"), 118);
  assert.equal(oversToBalls(19.4), 118);
  assert.equal(oversToBalls("20"), 120);
  assert.equal(oversToBalls(0.1), 1);
  assert.equal(ballsToOvers(118), "19.4");
  assert.equal(ballsToOvers(120), "20");
  assert.throws(() => oversToBalls("19.6"), RangeError);
  assert.throws(() => oversToBalls("19.45"), RangeError);
  assert.throws(() => oversToBalls("-1"), RangeError);
});

test("a bowled-out side counts its full quota", () => {
  assert.equal(nrrBalls({ overs: "18.2", allOut: true, quota: 20 }), 120);
  assert.equal(nrrBalls({ overs: "18.2", allOut: false, quota: 20 }), 110);
  assert.throws(() => nrrBalls({ overs: "18.2", allOut: true }), RangeError);
});

test("one match: 200 off 20 overs, 180 conceded off 20 overs = +1.000", () => {
  const r = netRunRate([{ quota: 20, batting: { runs: 200, overs: "20" }, bowling: { runs: 180, overs: "20" } }]);
  assert.equal(r.runRateFor, 10);
  assert.equal(r.runRateAgainst, 9);
  assert.equal(r.nrr, 1);
  assert.equal(formatNRR(r.nrr), "+1.000");
});

test("all out in 18.2 overs counts as 20 overs; a chase won in 18.2 counts as 18.2", () => {
  // bowled out for 150 in 18.2 (quota 20): 150 / 20 = 7.5 per over; opponents chased 151 in 18.2 = 151 / (110 / 6)
  const r = netRunRate([{ quota: 20, batting: { runs: 150, overs: "18.2", allOut: true }, bowling: { runs: 151, overs: "18.2" } }]);
  assert.equal(r.oversFaced, "20");
  assert.equal(r.oversBowled, "18.2");
  assert.equal(r.runRateFor, 7.5);
  assert.equal(Math.round(r.runRateAgainst * 1000) / 1000, 8.236);
  assert.equal(r.nrr, -0.736);
  assert.equal(formatNRR(r.nrr), "-0.736");
});

test("a tournament sums runs and overs before dividing; no-result matches are left out", () => {
  const r = netRunRate([
    { quota: 20, batting: { runs: 180, overs: "20" }, bowling: { runs: 150, overs: "20", allOut: false } },
    { quota: 20, batting: { runs: 120, overs: "15.3" }, bowling: { runs: 119, overs: "20" } },
    { quota: 20, noResult: true, batting: { runs: 40, overs: "5" }, bowling: { runs: 0, overs: "0" } },
  ]);
  assert.equal(r.matches, 2);
  assert.equal(r.runsFor, 300);
  assert.equal(r.oversFaced, "35.3"); // 120 + 93 = 213 balls
  assert.equal(r.oversBowled, "40");
  // 300 / (213 / 6) - 269 / 40 = 8.4507 - 6.725 = 1.7257
  assert.equal(r.nrr, 1.726);
});

test("formatNRR and bad input", () => {
  assert.equal(formatNRR(0), "0.000");
  assert.equal(formatNRR(-1.25), "-1.250");
  assert.equal(formatNRR(0.5124), "+0.512");
  assert.throws(() => netRunRate([]), RangeError);
  assert.throws(() => netRunRate([{ quota: 20, batting: { runs: -1, overs: "20" }, bowling: { runs: 1, overs: "20" } }]), RangeError);
});
