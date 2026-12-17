#!/usr/bin/env node
/* SchwimmPlan – validation tally.
   Reads the "## Log" table in VALIDATION.md, counts the signals and applies the
   PASS / AMBIGUOUS / FAIL thresholds from the same file. Offline, no dependencies.
   Usage:  node tools/tally-validation.js            -> prints the tally
           node tools/tally-validation.js --write    -> also rewrites "## Interim tally" in VALIDATION.md */
"use strict";
const fs = require("fs");
const path = require("path");

const BASE_REACHED = 40;
const YES = new Set(["ja", "j", "yes", "y", "x", "✓", "✔", "true", "1"]);
const FREE_TIERS = new Set(["", "-", "–", "free", "gratis", "kostenlos", "0", "€0", "0€"]);

const norm = (s) => String(s == null ? "" : s).trim().toLowerCase();
const isYes = (s) => YES.has(norm(s));

function splitRow(line) {
  const t = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return t.split("|").map((c) => c.trim());
}

/* Returns array of row objects keyed by lower-cased header text. */
function parseLog(md) {
  const lines = md.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+Log\s*$/i.test(l.trim()));
  if (start < 0) throw new Error("No '## Log' section found");
  const table = [];
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i].trim();
    if (/^##\s/.test(l)) break;
    if (l.startsWith("|")) table.push(l);
  }
  if (table.length < 2) throw new Error("Log table missing header/separator");
  const headers = splitRow(table[0]).map(norm);
  return table.slice(2)
    .map(splitRow)
    .filter((cells) => cells.some((c) => c !== ""))
    .map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""])));
}

function col(row, prefix) {
  const key = Object.keys(row).find((k) => k.startsWith(prefix));
  return key ? row[key] : "";
}

function tally(rows) {
  const reachedRows = rows.filter((r) => isYes(col(r, "reached")));
  const t = {
    reached: reachedRows.length,
    waitlist: 0,
    paidTier: 0,
    sessionUses: 0,
    clubInterest: 0,
    onlyFree: 0,
    priceAnswers: [],
  };
  for (const r of rows) {
    if (isYes(col(r, "waitlist"))) {
      t.waitlist++;
      if (!FREE_TIERS.has(norm(col(r, "tier")))) t.paidTier++;
    }
    if (isYes(col(r, "used in session"))) t.sessionUses++;
    if (isYes(col(r, "written club interest"))) t.clubInterest++;
    if (isYes(col(r, "only if free"))) t.onlyFree++;
    const price = col(r, "price");
    if (price) t.priceAnswers.push(price);
  }
  t.decision = decide(t);
  return t;
}

/* Thresholds as written in VALIDATION.md. */
function decide(t) {
  if (t.reached < BASE_REACHED) return { status: "open", reason: `base not reached (${t.reached}/${BASE_REACHED})` };
  if (t.waitlist < 4) return { status: "FAIL", reason: "fewer than 4 waitlist entries" };
  if (t.onlyFree * 2 > t.reached) return { status: "FAIL", reason: "most responses: only if free" };
  if (t.waitlist >= 10 && t.paidTier >= 5 && t.sessionUses >= 3 && t.clubInterest >= 1)
    return { status: "PASS", reason: "all PASS thresholds met" };
  return { status: "AMBIGUOUS", reason: t.clubInterest === 0 ? "no written club interest" : "4–9 entries or other threshold missing" };
}

function render(t) {
  return [
    `- Reached: ${t.reached} / ${BASE_REACHED}`,
    `- Waitlist entries: ${t.waitlist} (paid tier: ${t.paidTier})`,
    `- Real-session uses: ${t.sessionUses}`,
    `- Written club interest: ${t.clubInterest}`,
    `- "Only if free" answers: ${t.onlyFree}`,
    `- Price "too expensive" answers: ${t.priceAnswers.length ? t.priceAnswers.join("; ") : "none yet"}`,
    `- Decision: ${t.decision.status} (${t.decision.reason})`,
  ].join("\n");
}

function replaceTally(md, block) {
  const re = /(##\s+Interim tally\s*\n)([\s\S]*?)(?=\n##\s|\s*$)/;
  if (!re.test(md)) throw new Error("No '## Interim tally' section found");
  return md.replace(re, (_, head) => head.trimEnd() + "\n\n" + block + "\n");
}

module.exports = { parseLog, tally, decide, render, replaceTally, BASE_REACHED };

if (require.main === module) {
  const file = path.resolve(__dirname, "..", "VALIDATION.md");
  const md = fs.readFileSync(file, "utf8");
  const t = tally(parseLog(md));
  const block = render(t);
  console.log(block);
  if (process.argv.includes("--write")) {
    fs.writeFileSync(file, replaceTally(md, block));
    console.log("\nVALIDATION.md updated.");
  }
}
