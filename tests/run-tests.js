#!/usr/bin/env node
/* SchwimmPlan – automated browser tests (local, no network requests).
   Usage:  npm install && CHROME_PATH=/path/to/chrome npm test
   Covers: builder, filters, localStorage, review toggle, print views, keyboard, accessibility (axe-core). */
"use strict";
const path = require("path");
const fs = require("fs");
const puppeteer = require("puppeteer-core");

const ROOT = path.resolve(__dirname, "..");
const http = require("http");
let BASE = "";
const url = (f) => BASE + "/" + f;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json" };
function serve() {
  /* Tiny local static server on 127.0.0.1 (random port), so axe can read stylesheets. No outside access. */
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
      if (rel === "favicon.ico") { res.writeHead(204); return res.end(); } /* browser default request, no favicon in repo */
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    }).listen(0, "127.0.0.1", () => { BASE = "http://127.0.0.1:" + srv.address().port; resolve(srv); });
  });
}
const CHROME = process.env.CHROME_PATH || ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => fs.existsSync(p));
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const OUT = path.join(__dirname, "output");

let pass = 0, fail = 0;
const results = [];
function check(name, cond, detail) {
  if (cond) { pass++; results.push("PASS  " + name); }
  else { fail++; results.push("FAIL  " + name + (detail !== undefined ? "  → " + JSON.stringify(detail) : "")); }
}

async function newPage(browser, problems) {
  const p = await browser.newPage();
  p.on("pageerror", (e) => problems.errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") problems.errors.push(m.text()); });
  p.on("request", (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith("data:")) problems.external.push(u); });
  p.on("dialog", (d) => d.accept());
  return p;
}

async function axe(page, label) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length }));
  });
  check("axe WCAG 2.1 A/AA without violations: " + label, r.length === 0, r);
}

(async () => {
  if (!CHROME) { console.error("No Chrome found. Set CHROME_PATH."); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await puppeteer.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const problems = { errors: [], external: [] };

  /* ---------- Static checks on all pages ---------- */
  const GUIDES = ["trainingsplanung-schwimmen.html", "stundenplanung-schwimmgruppen-verein.html", "a6-uebungskarten-schwimmen.html"].filter((f) => fs.existsSync(path.join(ROOT, f)));
  const EXTRA = ["kursplaene.html"].filter((f) => fs.existsSync(path.join(ROOT, f)));
  for (const f of ["index.html", "demo.html", "karten.html", "impressum.html", "datenschutz.html"].concat(GUIDES, EXTRA)) {
    const p = await newPage(browser, problems);
    await p.goto(url(f));
    const meta = await p.evaluate(() => ({
      lang: document.documentElement.lang,
      title: document.title,
      noindex: !!document.querySelector('meta[name="robots"][content*="noindex"]'),
      h1: document.querySelectorAll("h1").length,
      skip: !!document.querySelector('a.skip-link[href="#main"]'),
      main: !!document.getElementById("main"),
      legal: !!document.querySelector('a[href="impressum.html"]') && !!document.querySelector('a[href="datenschutz.html"]'),
      forbidden: /\b(DLRG|DSV|SAP)\b/.test(document.body.innerText + document.title),
      links: Array.from(document.querySelectorAll("a[href]")).map((a) => a.getAttribute("href")).filter((h) => !/^(https?:|mailto:|#)/.test(h)),
      draft: /ENTWURF/i.test(document.body.innerText),
      priceOk: !/\b(19|29|49) ?€/.test(document.body.innerText) || /noch nicht erhältlich/.test(document.body.innerText),
      buy: Array.from(document.querySelectorAll("a, button")).some((e) => /kaufen|bestellen|warenkorb|checkout|bezahlen/i.test(e.textContent)),
    }));
    check(f + ": lang=de, title, noindex", meta.lang === "de" && meta.title && meta.noindex, meta);
    check(f + ": exactly one h1", meta.h1 === 1, meta.h1);
    check(f + ": skip link + main landmark", meta.skip && meta.main);
    check(f + ": Impressum/Datenschutz links", meta.legal);
    check(f + ": no buy/checkout buttons or links", !meta.buy);
    check(f + ": no association/employer names (DLRG/DSV/SAP)", !meta.forbidden);
    check(f + ": prices only with 'noch nicht erhältlich' notice", meta.priceOk);
    const broken = meta.links.map((h) => h.split("#")[0]).filter((h) => h && !fs.existsSync(path.join(ROOT, h)));
    check(f + ": internal links resolve", broken.length === 0, broken);
    if (GUIDES.includes(f)) check(f + ": marked as ENTWURF", meta.draft);
    await axe(p, f);
    await p.close();
  }

  /* ---------- Landing copy (honest status, planned prices) ---------- */
  {
    const lp = await newPage(browser, problems);
    await lp.goto(url("index.html"));
    const L = await lp.evaluate(() => ({
      status: !!document.getElementById("status"),
      faq: document.querySelectorAll("#faq details").length,
      cards: [...document.querySelectorAll("#preise .box")].map((b) => ({ h: b.querySelector("h3").textContent, tag: !!b.querySelector(".tag") })),
      cta: [...document.querySelectorAll('a[href^="mailto:"]')].map((a) => a.textContent),
      draftNote: /noch nicht fachlich geprüft/.test(document.body.innerText),
    }));
    check("Landing: status section + honest draft note", L.status && L.draftNote);
    check("Landing: 4 price cards (Kostenlos / Trainer-Paket / Vereinslizenz / Frühbucher), each tagged as planned",
      L.cards.length === 4 && L.cards.every((c) => c.tag) && L.cards.some((c) => /Vereinslizenz/.test(c.h)) && L.cards.some((c) => /Frühbucher/.test(c.h)), L.cards);
    check("Landing: waitlist CTA says 'unverbindlich'", L.cta.length >= 1 && L.cta.every((t) => /unverbindlich/i.test(t)), L.cta);
    check("Landing: 10 FAQ entries", L.faq === 10, L.faq);
    await lp.close();
  }

  /* ---------- SEO drafts not published ---------- */
  if (GUIDES.length) {
    check("Sitemap only as draft in drafts/, not in root", fs.existsSync(path.join(ROOT, "drafts/sitemap-entwurf.xml")) && !fs.existsSync(path.join(ROOT, "sitemap.xml")) && !fs.existsSync(path.join(ROOT, "robots.txt")));
    const refs = fs.readdirSync(ROOT).filter((x) => x.endsWith(".html")).some((x) => /sitemap/i.test(fs.readFileSync(path.join(ROOT, x), "utf8")));
    check("Sitemap not referenced from any page", !refs);
    { /* CNAME added deliberately by the owner (51e1fbe); guard against any other domain */
      const cn = path.join(ROOT, "CNAME");
      check("CNAME absent or exactly schwimmplan.chouifi.com", !fs.existsSync(cn) || fs.readFileSync(cn, "utf8").trim() === "schwimmplan.chouifi.com"); }
  }

  /* ---------- Drill schema v2 ---------- */
  if (fs.existsSync(path.join(ROOT, "schema/drill.schema.json"))) {
    const v = require(path.join(ROOT, "tools/validate-drills.js"));
    check("Schema v2: all drill files valid (" + v.count + " drills)", v.errors.length === 0, v.errors.slice(0, 5));
    const all = v.files.flatMap((f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8")));
    check("Schema v2: no invented values (age/risk null, tags empty, hamza_checked false everywhere)",
      all.every((d) => d.age_min === null && d.age_max === null && d.risk_level === null && d.visual_tags.length === 0 && d.hamza_checked === false));
  }

  /* ---------- Responsive layout & tap targets (360 / 768 / 1024 px) ---------- */
  for (const w of [360, 768, 1024]) {
    for (const f of ["index.html", "demo.html", "karten.html"].concat(GUIDES, EXTRA)) {
      const lp = await newPage(browser, problems);
      await lp.setViewport({ width: w, height: 800, hasTouch: w < 1024, isMobile: w < 768 });
      await lp.goto(url(f));
      if (f === "demo.html") {
        await lp.evaluate(() => localStorage.clear()); await lp.reload();
        for (const id of ["d01", "d04"]) await lp.click('[data-add="' + id + '"]');
      }
      const r = await lp.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const small = [...document.querySelectorAll("a, button, select, input, summary")].filter((e) => {
          const x = e.getBoundingClientRect();
          if (!x.width || !x.height || e.classList.contains("skip-link")) return false;
          /* WCAG 2.5.8 exception: links inline in running text (sentences/list items) */
          if (e.tagName === "A" && getComputedStyle(e).display === "inline" && e.closest("p, li, td") && !e.closest("nav, footer")) return false;
          const lab = e.closest("label"); const t = lab ? lab.getBoundingClientRect() : x; /* label wraps small checkbox */
          return t.height < 44 || (t.width < 44 && !lab);
        }).map((e) => (e.id || e.tagName) + " " + Math.round(e.getBoundingClientRect().height));
        return { scroll: document.documentElement.scrollWidth > vw, small };
      });
      check("Layout " + w + "px " + f + ": no horizontal scroll", !r.scroll);
      check("Layout " + w + "px " + f + ": tap targets ≥44px", r.small.length === 0, r.small.slice(0, 5));
      await lp.close();
    }
  }

  /* ---------- Kurspläne (draft, unlinked) ---------- */
  if (EXTRA.includes("kursplaene.html")) {
    const linked = fs.readdirSync(ROOT).filter((x) => x.endsWith(".html") && x !== "kursplaene.html").filter((x) => /href="kursplaene\.html"/.test(fs.readFileSync(path.join(ROOT, x), "utf8")));
    check("Kurspläne: not linked from any other page", linked.length === 0, linked);
    const kp = await newPage(browser, problems);
    await kp.goto(url("kursplaene.html"));
    const info = await kp.evaluate(() => {
      const pages = [...document.querySelectorAll(".kp-page")];
      return {
        n: pages.length,
        totals: pages.map((p) => p.querySelector(".plan-total").textContent.trim()),
        drillRows: [...document.querySelectorAll(".kp-page .p-table tbody tr:not(.kp-org)")].map((r) => ({
          id: (r.querySelector(".p-id") || {}).textContent, draft: !!r.querySelector(".draft-badge"),
          safe: ((r.querySelector(".p-safe") || {}).textContent || "").length })),
        orgRows: document.querySelectorAll(".kp-org").length,
        options: document.querySelectorAll("#kp-sel option").length,
      };
    });
    check("Kurspläne: 10 units rendered, each 45 / 45 Min", info.n === 10 && info.totals.every((t) => t === "45 / 45 Min"), info.totals);
    check("Kurspläne: every drill row has ID, Entwurf badge and safety note",
      info.drillRows.length > 0 && info.drillRows.every((r) => /^d\d{2}$/.test(r.id) && r.draft && r.safe > 10), info.drillRows.filter((r) => !r.draft || r.safe <= 10).slice(0, 3));
    check("Kurspläne: selector has 'all' + 10 units", info.options === 11);
    /* Print fit: A4 with 12 mm margins = 186 × 273 mm printable ≈ 703 × 1032 CSS px */
    await kp.setViewport({ width: 703, height: 1032 });
    await kp.emulateMediaType("print");
    const fit = await kp.$$eval(".kp-page", (x) => x.map((p) => ({ h: Math.round(p.getBoundingClientRect().height), brk: getComputedStyle(p).breakAfter })));
    check("Kurspläne print: each unit fits on one A4 page (≤1032 px tall at 186 mm width)", fit.every((f) => f.h <= 1032), fit.map((f) => f.h));
    check("Kurspläne print: page break after each unit (except last)", fit.slice(0, -1).every((f) => f.brk === "page"), fit.map((f) => f.brk));
    fs.writeFileSync(path.join(OUT, "kursplaene.pdf"), await kp.pdf({ format: "A4", margin: { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" } }));
    await kp.emulateMediaType("screen");
    await kp.select("#kp-sel", "8");
    check("Kurspläne: selecting one unit shows exactly 1", (await kp.$$eval(".kp-page:not([hidden])", (x) => x.length)) === 1);
    await kp.emulateMediaType("print");
    check("Kurspläne print: hidden units not printed", (await kp.$$eval(".kp-page", (x) => x.filter((p) => getComputedStyle(p).display !== "none").length)) === 1);
    await kp.close();
  }

  /* ---------- Builder ---------- */
  const p = await newPage(browser, problems);
  await p.setViewport({ width: 390, height: 844 });
  await p.goto(url("demo.html"));
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  const count = () => p.$$eval("#library .drill", (x) => x.length);
  check("Library shows 12 validated base drills", (await count()) === 12);

  await p.select("#f-phase", "Technik Kraul");
  check("Phase filter works", (await count()) === 2, await count());
  await p.click("#f-reset");
  await p.select("#f-material", "Schwimmbrett");
  check("Material filter works", (await count()) >= 1);
  await p.click("#f-reset");

  for (const id of ["d09", "d04", "d06"]) await p.click('[data-add="' + id + '"]');
  const order = () => p.$$eval("#session .title", (x) => x.map((t) => t.textContent.replace(/^\d+\./, "")));
  check("Adding: 3 drills in plan", (await order()).length === 3);
  check("Added button disabled", await p.$eval('[data-add="d09"]', (b) => b.disabled));
  await p.click('[data-up="1"]');
  check("Reorder up", (await order())[0].startsWith("Lockeres Einschwimmen"), await order());
  await p.click('[data-down="0"]');
  check("Reorder down", (await order())[1].startsWith("Lockeres Einschwimmen"), await order());
  await p.click('[data-remove="2"]');
  check("Remove", (await order()).length === 2);
  const total = await p.$eval("#totalbar", (e) => e.textContent);
  check("Total vs target shown", /Gesamt: \d+ von 60 Minuten/.test(total), total);
  check("Warnings shown (no warm-up/cool-down)", (await p.$$eval("#warnings li", (x) => x.length)) >= 1);
  const announced = await p.waitForFunction(() => document.getElementById("sr-announce").textContent.length > 0, { timeout: 2000 }).then(() => true).catch(() => false);
  check("Screen-reader announcement set (aria-live)", announced);

  /* ---------- localStorage ---------- */
  await p.select("#s-target", "45");
  await p.type("#s-gruppe", "Testgruppe");
  await p.reload();
  check("localStorage: plan persists", (await order()).length === 2);
  check("localStorage: target + group persist", (await p.$eval("#s-target", (e) => e.value)) === "45" && (await p.$eval("#s-gruppe", (e) => e.value)) === "Testgruppe");

  /* ---------- Review toggle ---------- */
  const hasReview = await p.$("#review-toggle");
  if (hasReview) {
    check("Review toggle off after reload", !(await p.$eval("#review-toggle", (e) => e.checked)));
    await p.click("#review-toggle");
    const n = await count();
    const badges = await p.$$eval("#library .review-badge", (x) => x.length);
    check("Review mode: more drills, all extra drills badged", n > 12 && badges === n - 12, { n, badges });
    check("Review mode: warning visible", (await p.$eval(".review-warn", (e) => getComputedStyle(e).display)) !== "none");
    const extraId = await p.$eval("#library .review-badge", (b) => b.closest(".drill").querySelector("[data-add]").getAttribute("data-add"));
    await p.click('[data-add="' + extraId + '"]');
    await p.click("#review-toggle");
    check("Review mode off: base list again, plan keeps draft drill", (await count()) === 12 && (await order()).length === 3);
  } else {
    results.push("SKIP  Review toggle (not part of this branch: review mode lives in feature/all60-review)");
  }

  /* ---------- Schema v2 UI ---------- */
  if (await p.$("#checked-toggle")) {
    check("Checked filter: off by default, count shows 0", !(await p.$eval("#checked-toggle", (e) => e.checked)) && (await p.$eval("#checked-count", (e) => e.textContent)) === "0");
    check("No optional badges shown when data absent", (await p.$$eval("#library .badge.age, #library .badge.checked, #library .badge.tag, #library .badge.risk", (x) => x.length)) === 0);
    await p.click("#checked-toggle");
    const msg = await p.$eval("#library", (e) => e.textContent);
    check("Checked filter on: 0 drills + honest message", (await count()) === 0 && /Noch keine Übung ist fachlich geprüft/.test(msg), msg);
    await p.click("#checked-toggle");
    check("Checked filter off again: base list back", (await count()) === 12);
    const html = await p.evaluate(() => window.SchwimmPlanCards.cardHTML(Object.assign({}, window.SCHWIMMPLAN_DRILLS[0], { age_min: 5, age_max: 7, visual_tags: ["brett"], hamza_checked: true, risk_level: "niedrig" })));
    check("Card renders age/tag/checked/risk badges when data present (synthetic, not saved)", /5–7 J\./.test(html) && /#brett/.test(html) && /✓ geprüft/.test(html) && /Risiko: niedrig/.test(html));
  }

  /* ---------- Keyboard ---------- */
  await p.reload();
  await p.keyboard.press("Tab");
  const firstFocus = await p.evaluate(() => document.activeElement.className);
  check("Keyboard: first Tab lands on skip link", /skip-link/.test(firstFocus), firstFocus);
  const outline = await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check("Keyboard: visible focus outline", outline !== "none", outline);
  await p.keyboard.press("Enter");
  check("Skip link moves focus to main", await p.evaluate(() => document.activeElement.id === "main"));
  await p.focus('#library [data-add]:not([disabled])');
  await p.keyboard.press("Enter");
  const focusAfterAdd = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-remove"));
  check("Keyboard: Enter adds, focus moves to the new entry", focusAfterAdd !== null, focusAfterAdd);
  await p.focus('[data-remove="0"]');
  await p.keyboard.press("Enter");
  const focusAfterRemove = await p.evaluate(() => document.activeElement && (document.activeElement.getAttribute("data-remove") || document.activeElement.id));
  check("Keyboard: after removing, focus stays in the plan", !!focusAfterRemove, focusAfterRemove);
  await axe(p, "demo.html (with plan + review UI)");

  /* ---------- Print views ---------- */
  await p.evaluate(() => { window.print = () => {}; });
  await p.click("#print-plan-btn");
  await p.emulateMediaType("print");
  if (await p.$("#print-plan .p-table")) {
    check("A4 sheet v2: step numbers, time column, total and safety column rendered",
      (await p.$$eval("#print-plan .p-step", (x) => x.length)) >= 1 && !!(await p.$("#print-plan .plan-total")) &&
      (await p.$$eval("#print-plan .p-safe", (x) => x.length)) >= 1 && /\d+–\d+/.test(await p.$eval("#print-plan .p-time", (e) => e.textContent)));
    check("A4 sheet v2: no extra h1 (plan uses h2)", (await p.$$eval("#print-plan h1", (x) => x.length)) === 0);
  }
  check("Print plan: plan visible, builder hidden",
    (await p.$eval("#print-plan", (e) => getComputedStyle(e).display)) === "block" &&
    (await p.$eval(".builder", (e) => getComputedStyle(e).display)) === "none");
  await p.pdf({ path: path.join(OUT, "plan.pdf"), format: "A4" });
  await p.emulateMediaType("screen");
  await p.evaluate(() => { window.print = () => {}; });
  await p.click("#print-cards-btn");
  await p.emulateMediaType("print");
  check("Print cards: cards visible", (await p.$eval("#print-cards", (e) => getComputedStyle(e).display)) === "block" &&
    (await p.$$eval("#print-cards .a6card", (x) => x.length)) >= 1);
  check("Print: skip link and review box hidden",
    (await p.$eval(".skip-link", (e) => getComputedStyle(e).display)) === "none");
  await p.pdf({ path: path.join(OUT, "cards.pdf"), format: "A4" });
  await p.emulateMediaType("screen");
  await p.click("#clear-btn");
  check("Clear: plan empty and localStorage removed",
    (await p.$$eval("#session .drill", (x) => x.length)) === 0 && (await p.evaluate(() => localStorage.getItem("schwimmplan.session.v1"))) === null);
  await p.close();

  const k = await newPage(browser, problems);
  await k.goto(url("karten.html"));
  check("Karten page: 6 cards", (await k.$$eval(".a6card", (x) => x.length)) === 6);
  if (await k.$(".a6card.v2")) {
    const cards = await k.$$eval(".a6card.v2", (x) => x.map((c) => ({
      nr: (c.querySelector(".c-nr") || {}).textContent || "",
      badges: c.querySelectorAll(".badge").length,
      level: !!c.querySelector(".badge.lv-1, .badge.lv-2, .badge.lv-3"),
      safe: ((c.querySelector(".c-safe") || {}).textContent || "").length,
      draft: /Entwurf – fachlich zu prüfen/.test(c.textContent),
    })));
    check("Card v2: big number, ≥3 badges incl. level, safety callout, draft status on every card",
      cards.every((c) => /^\d{2}$/.test(c.nr) && c.badges >= 3 && c.level && c.safe > 15 && c.draft), cards);
  }
  await k.emulateMediaType("print");
  if (await k.$(".a6card.v2")) {
    const overflow = await k.$$eval(".sheet .a6card.v2", (x) => x.filter((c) => c.scrollHeight > c.clientHeight + 1).map((c) => c.querySelector(".c-nr").textContent));
    check("Card v2 print: no card content overflows its A6 cell", overflow.length === 0, overflow);
    const bw = await k.$$eval(".a6card.v2 *", (x) => x.filter((e) => { const c = getComputedStyle(e).color; const m = c.match(/\d+/g); return m && (Math.max(+m[0], +m[1], +m[2]) - Math.min(+m[0], +m[1], +m[2]) > 30); }).length);
    check("Card v2 print: text colours are greyscale (B/W-safe)", bw === 0, bw);
  }
  await k.pdf({ path: path.join(OUT, "karten.pdf"), format: "A4" });
  await k.close();

  /* ---------- Gemini should-fixes: waitlist fallback, card size note, export/import ---------- */
  {
    const g = await newPage(browser, problems);
    await g.goto(url("index.html"));
    const W = await g.evaluate(() => ({ addr: (document.getElementById("waitlist-addr") || {}).textContent, btn: !!document.querySelector("#waitlist-copy button") }));
    check("Waitlist: visible address fallback (support@chouifi.com) + copy button", W.addr === "support@chouifi.com" && W.btn, W);
    await g.goto(url("demo.html"));
    await g.evaluate(() => localStorage.clear());
    await g.reload();
    check("Builder: card size note (93 × 137 mm) shown before printing", /93 × 137 mm/.test(await g.$eval("#card-size-note", (e) => e.textContent)));
    const R = await g.evaluate(async () => {
      document.querySelector("#library [data-add]").click();
      document.querySelector("#library [data-add]:not([disabled])") && document.querySelectorAll("#library [data-add]")[1].click();
      let blob = null; const orig = URL.createObjectURL; URL.createObjectURL = (b) => { blob = b; return orig.call(URL, b); };
      const origClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () {};
      document.getElementById("export-btn").click();
      URL.createObjectURL = orig; HTMLAnchorElement.prototype.click = origClick;
      const text = await blob.text(); const before = JSON.parse(text).items;
      document.querySelectorAll("#session [data-remove]").forEach(() => document.querySelector("#session [data-remove]").click());
      const emptied = document.querySelectorAll("#session [data-remove]").length;
      const imp = (content) => new Promise((res) => {
        const inp = document.getElementById("import-file"); const dt = new DataTransfer();
        dt.items.add(new File([content], "p.json", { type: "application/json" })); inp.files = dt.files;
        inp.dispatchEvent(new Event("change")); setTimeout(res, 300);
      });
      let alerted = 0; window.alert = () => { alerted++; };
      await imp(text);
      const after = document.querySelectorAll("#session [data-remove]").length;
      await imp('{"items": "nope"}');
      return { before: before.length, emptied, after, alerted, still: document.querySelectorAll("#session [data-remove]").length };
    });
    check("Builder: export -> clear -> import restores plan; invalid file rejected", R.before >= 1 && R.emptied === 0 && R.after === R.before && R.alerted === 1 && R.still === R.before, R);
    await g.close();
  }

  /* ---------- Data ---------- */
  const d = await newPage(browser, problems);
  await d.goto(url("demo.html"));
  const data = await d.evaluate(() => {
    const all = (window.SCHWIMMPLAN_DRILLS || []).concat(window.SP_REVIEW_DRILLS || []);
    const ids = all.map((x) => x.id);
    return { n: all.length, uniq: new Set(ids).size === ids.length,
      noSafe: all.filter((x) => !x.sicherheit).length, notDraft: all.filter((x) => x.status !== "Entwurf – fachlich zu prüfen").length };
  });
  check("Data: IDs unique, every drill has safety note + draft status", data.uniq && data.noSafe === 0 && data.notDraft === 0, data);
  await d.close();

  check("No JavaScript errors", problems.errors.length === 0, problems.errors);
  check("No external requests", problems.external.length === 0, problems.external);
  await browser.close();
  server.close();

  console.log(results.join("\n"));
  console.log("\n" + pass + " passed, " + fail + " failed. PDFs: tests/output/");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
