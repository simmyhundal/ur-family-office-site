// Home: the hero preview is the sample portfolio, computed at load from the same prices and the same code as Try,
// so the two pages always agree.
import { $, spct, money, revealOnScroll } from "./util.mjs";
import { loadPrices, getJson } from "./data.mjs";
import { paint } from "./hero-assets.mjs";
import { previewModel, linePaths, heroAnswer, SAMPLE } from "./result.mjs";

revealOnScroll();

// Hero: the last word of the headline rotates through what Plus measures (401(k), home, startup, IRA, rental condo, business),
// and the Mac screen shows that asset against SPY (data/hero-assets.json, from the Plus demo). Screen readers get the whole
// question once (sr-only); reduced motion keeps the first word. ?word=N starts on word N (for screenshots).
async function hero() {
  const el = document.getElementById("roi-word");
  if (!el) return;
  const words = el.dataset.words.split("|"), screen = document.getElementById("hx"), link = el.closest("section")?.querySelector(".mac");
  let items = null, bench = "SPY";
  try {
    const d = await getJson("hero-assets.json");
    bench = d.benchmark;
    items = words.map((w) => d.words.find((x) => x.word === w));
    if (items.some((x) => !x)) items = null;
  } catch { /* the screenshot stays */ }
  const show = (i) => {
    el.textContent = words[i];
    if (!items) return;
    paint(screen, items[i], bench);
    if (link) link.setAttribute("href", items[i].href);
  };
  const start = Math.min(words.length - 1, Math.max(0, Number(new URLSearchParams(location.search).get("word")) || 0));
  show(start);
  if (items) screen.closest(".mac-screen").classList.add("live");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let i = start;
  setInterval(() => {
    el.classList.add("out"); screen?.classList.add("out");
    setTimeout(() => { i = (i + 1) % words.length; show(i); el.classList.remove("out"); screen?.classList.remove("out"); }, 280);
  }, 2400);
}
hero();

async function preview() {
  const p = await loadPrices();
  const m = previewModel(p.data);
  if (!m || m.mixAnnual == null) return;
  // The question first, then the honest answer (ahead, behind or level), then "Would yours?" (issue 181).
  const ans = heroAnswer(m, m.years);
  $("pv-q").textContent = ans.question; $("pv-ans").textContent = ans.answer; $("pv").dataset.tone = ans.tone;
  $("pv-m").textContent = spct(m.mixAnnual); $("pv-b").textContent = spct(m.benchAnnual); $("pv-bench2").textContent = m.bench;
  $("pv-sub").textContent = `${ans.gap} Three accounts, added up.`;
  const [mix, bench, put] = linePaths([m.mixValues, m.benchValues, m.putValues], 480, 190);
  $("pv-mline").setAttribute("d", mix); $("pv-bline").setAttribute("d", bench); $("pv-put").setAttribute("d", put);
  $("pv-fill").setAttribute("d", `${mix}L480,190L0,190Z`);
  $("pv").classList.add("ready");
}
preview().catch(() => { /* the placeholders stay; the card still opens Try */ });
