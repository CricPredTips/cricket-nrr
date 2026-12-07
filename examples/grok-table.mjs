// Explain a points table's net run rates in plain words with Grok (xAI API).
//
// cricket-nrr computes every NRR; Grok only explains the table it is given and is told never to change or add a number.
//   XAI_API_KEY=... node examples/grok-table.mjs [path/to/table.json]
// table.json: { "quota": 20, "teams": { "Team A": [match, ...], ... } } with matches as in README.md. Without a path, a small
// made-up table is used. API: POST https://api.x.ai/v1/responses (docs.grok.com). Set XAI_MODEL to use another Grok model.
import { readFileSync } from "node:fs";
import { netRunRate, formatNRR } from "../src/index.js";

const sample = {
  quota: 20,
  teams: {
    "Team A": [
      { batting: { runs: 180, overs: "20" }, bowling: { runs: 150, overs: "20" } },
      { batting: { runs: 120, overs: "15.3" }, bowling: { runs: 119, overs: "20" } },
    ],
    "Team B": [
      { batting: { runs: 150, overs: "18.2", allOut: true }, bowling: { runs: 151, overs: "18.2" } },
      { batting: { runs: 165, overs: "20" }, bowling: { runs: 160, overs: "20" } },
    ],
  },
};
const table = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], "utf8")) : sample;
const key = process.env.XAI_API_KEY;
if (!key) {
  console.error("set XAI_API_KEY (console.x.ai)");
  process.exit(64);
}

const rows = Object.entries(table.teams)
  .map(([team, matches]) => ({ team, ...netRunRate(matches.map((m) => ({ quota: table.quota, ...m }))) }))
  .sort((a, b) => b.nrr - a.nrr);
const lines = rows.map((r) =>
  `${r.team}: NRR ${formatNRR(r.nrr)} (scored ${r.runsFor} in ${r.oversFaced} overs, conceded ${r.runsAgainst} in ${r.oversBowled} overs, ${r.matches} matches)`);
console.log(lines.join("\n"));

const res = await fetch("https://api.x.ai/v1/responses", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
  body: JSON.stringify({
    model: process.env.XAI_MODEL || "grok-4.7",
    input: [
      {
        role: "system",
        content:
          "You explain cricket net run rate to fans in short, plain English. Use only the figures given; never change, round or add " +
          "a number, and never predict results. Say what each team's NRR means and why a bowled-out side counts its full overs.",
      },
      { role: "user", content: lines.join("\n") },
    ],
  }),
});
if (!res.ok) {
  console.error(`xAI API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  process.exit(1);
}
const body = await res.json();
const text = (body.output ?? [])
  .filter((item) => item.type === "message")
  .flatMap((item) => item.content ?? [])
  .filter((c) => c.type === "output_text")
  .map((c) => c.text)
  .join("\n");
console.log("\n" + (text || JSON.stringify(body).slice(0, 500)));
