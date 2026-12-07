# cricket-nrr

Net run rate (NRR) the way cricket tournament tables compute it, in one small JavaScript file with no dependencies.

**NRR = runs scored ÷ overs faced − runs conceded ÷ overs bowled**, summed over a team's matches.

Most quick calculators get two rules wrong:

1. **Overs are overs.balls.** `19.4` means 19 overs and 4 balls, which is 19⅔ overs, not 19.4.
2. **A bowled-out side counts its full quota.** Bowled out in 18.2 overs of a T20 counts as 20 overs faced. A side that
   finishes a chase early counts only the overs it used.

Matches with no result are left out. The same rules run the free calculator at
[cricketprediction.com/tools/net-run-rate-calculator](https://cricketprediction.com/tools/net-run-rate-calculator).

## Use

```js
import { netRunRate, formatNRR, oversToBalls, ballsToOvers } from "./src/index.js";

oversToBalls("19.4");   // 118
ballsToOvers(118);      // "19.4"

const r = netRunRate([
  // batting = this team's innings, bowling = the opponent's innings against it, quota = overs per side
  { quota: 20, batting: { runs: 150, overs: "18.2", allOut: true }, bowling: { runs: 151, overs: "18.2" } },
]);
r.oversFaced;           // "20"     bowled out, so the full quota counts
formatNRR(r.nrr);       // "-0.736"
```

| Function | What it gives |
|---|---|
| `oversToBalls(overs)` / `ballsToOvers(balls)` | Overs.balls ↔ balls, refusing figures like `19.6` |
| `nrrBalls({ overs, allOut, quota })` | The balls an innings counts for NRR |
| `netRunRate(matches)` | Runs, overs and run rates for and against, and the NRR (three decimals, as tables print it) |
| `formatNRR(nrr)` | `"+0.512"`, `"-1.250"`, `"0.000"` |

Every function throws a `RangeError` on impossible input, such as negative runs, a bowled-out innings with no quota, or a
table with no completed match.

## Explain a table with Grok

`examples/grok-table.mjs` computes a points table's NRRs with this library, then asks Grok (xAI API) to explain them in
plain words. The numbers always come from the library, and the prompt tells Grok never to change or add one.

```sh
XAI_API_KEY=... node examples/grok-table.mjs            # a small made-up table
XAI_API_KEY=... node examples/grok-table.mjs table.json # your own
```

## Test

```sh
npm test    # node --test, no install needed (Node 18+)
```

## Licence

MIT. Made by [CricketPrediction.com](https://cricketprediction.com).
