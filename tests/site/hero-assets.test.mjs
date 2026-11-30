// The Home hero's Mac screen (site/js/hero-assets.mjs). Invented figures.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { heroView } from "../../site/js/hero-assets.mjs";

test("excess against SPY leads; IRR, value and Sharpe follow", () => {
  const v = heroView({ label: "Example IRA", owner: "", kind: "account", value: 12345.6, irr: 0.1, bench_irr: 0.079, excess: 0.021, sharpe: 0.712, estimate: false, since: "2020-01-31" }, "SPY");
  assert.equal(v.big, "+2.1% a year vs SPY"); assert.equal(v.tone, "up");
  assert.equal(v.facts, "IRR 10.0% · $12,346 · Sharpe 0.71"); assert.equal(v.since, "2020");
  assert.equal(v.bars[0].w, 100); assert.equal(v.bars[1].w, 79);
});

test("a family asset is marked your estimate, has no Sharpe and names a non-you owner", () => {
  const v = heroView({ label: "Example rental", owner: "Mom & Dad", kind: "rental", value: 200000, irr: 0.05, bench_irr: 0.12, excess: -0.07, sharpe: null, estimate: true, since: "2012-07-02" }, "SPY");
  assert.equal(v.big, "−7.0% a year vs SPY"); assert.equal(v.tone, "down");
  assert.equal(v.facts, "IRR 5.0% · $200,000 (your estimate)"); assert.equal(v.name, "Example rental · Mom & Dad");
});

test("the committed hero data has one entry per rotating word", async () => {
  const home = (await readFile(new URL("../../site/index.html", import.meta.url), "utf8")).replace(/<span data-plan-name="[a-z]+"[^>]*>([^<]*)<\/span>/g, "$1").replace(/ data-tpl-[a-z-]+="[^"]*"/g, "");  // plan-name markers dropped
  const hero = JSON.parse(await readFile(new URL("../../site/data/hero-assets.json", import.meta.url), "utf8"));
  const words = home.match(/data-words="([^"]+)"/)[1].split("|");
  assert.deepEqual(hero.words.map((w) => w.word), words);
  const fig = home.match(/<figure class="mac-wrap[\s\S]*?<\/figure>/)[0];
  assert.match(fig, /class="shot-tag">Click to see UFO Plus</); assert.match(fig, /id="hx" aria-hidden="true"/); assert.match(fig, /class="hx-k">ROI per account vs\. SPY</);
});
