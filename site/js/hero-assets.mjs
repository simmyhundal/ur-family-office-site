// Home hero: the Mac screen shows a small "ROI per account vs. SPY" exhibit (Details, Exhibit 4) for the word the headline is on.
// Figures come from data/hero-assets.json, which scripts/build_site_plus_demo.py writes from the Plus demo's own data,
// so Home and the demo always agree (tests/test_site_plus_demo.py pins it). Invented household; not advice.
import { money } from "./util.mjs";

const signed = (x) => (x == null ? "n/a" : (x < 0 ? "−" : "+") + Math.abs(x * 100).toFixed(1) + "%");
const plain = (x) => (x == null ? "n/a" : (x < 0 ? "−" : "") + Math.abs(x * 100).toFixed(1) + "%");

/** What the screen shows for one word: the big excess line, two bars (asset IRR vs the benchmark's on the same money), and the small line. */
export function heroView(item, bench) {
  const tone = item.excess == null ? "flat" : Math.abs(item.excess) < 0.005 ? "flat" : item.excess > 0 ? "up" : "down";
  const big = item.excess == null ? `No ${bench} comparison` : `${signed(item.excess)} a year vs ${bench}`;
  const top = Math.max(Math.abs(item.irr ?? 0), Math.abs(item.bench_irr ?? 0)) || 1;
  const w = (x) => (x == null ? 0 : Math.max(2, Math.round((Math.max(0, x) / top) * 100)));
  const name = item.owner && item.owner !== "You" ? `${item.label} · ${item.owner}` : item.label;
  const facts = [`IRR ${plain(item.irr)}`, `${money(item.value)}${item.estimate ? " (your estimate)" : ""}`];
  if (item.sharpe != null) facts.push(`Sharpe ${item.sharpe.toFixed(2)}`);
  return { tone, big, name, since: item.since ? item.since.slice(0, 4) : "", facts: facts.join(" · "),
    bars: [{ label: item.label, value: plain(item.irr), w: w(item.irr), role: "mix" }, { label: `${bench}, same money`, value: plain(item.bench_irr), w: w(item.bench_irr), role: "bench" }] };
}

/** Fill the screen (#hx) for one item. */
export function paint(root, item, bench) {
  const v = heroView(item, bench), q = (s) => root.querySelector(s);
  q(".hx-k").textContent = `ROI per account vs. ${bench}`;
  q(".hx-name").textContent = v.name;
  q(".hx-since").textContent = v.since ? `Since ${v.since}` : "";
  q(".hx-big").textContent = v.big; q(".hx-big").dataset.tone = v.tone;
  root.querySelectorAll(".hx-bar").forEach((row, i) => {
    const b = v.bars[i];
    row.querySelector(".hx-l").textContent = b.label; row.querySelector(".hx-v").textContent = b.value;
    row.querySelector("i").style.width = b.w + "%";
  });
  q(".hx-facts").textContent = v.facts;
}
