#!/usr/bin/env node
/* Unit tests for tools/tally-validation.js (plain Node, no browser). */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { parseLog, tally, replaceTally, render } = require("../tools/tally-validation.js");

const HEAD = "| Date | Person / role (no full names) | Channel | Reached? | Demo seen? | Waitlist? | Tier | Pays: self/club | Used in session? | Written club interest? | Only if free? | Price \"too expensive\" | Notes |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|";
const row = (o) => `| 18.12 | ÜL A | training | ${o.r || "ja"} | ja | ${o.w || ""} | ${o.t || ""} | club | ${o.s || ""} | ${o.c || ""} | ${o.f || ""} | ${o.p || ""} | |`;
const doc = (rows) => `# V\n\n## Log\n\n${HEAD}\n${rows.join("\n")}\n\n## Interim tally\n\n- old\n`;
const many = (n, o) => Array.from({ length: n }, () => row(o));

let n = 0;
function test(name, fn) { fn(); n++; console.log("PASS  " + name); }

test("real VALIDATION.md parses and is 'open' with empty log", () => {
  const md = fs.readFileSync(path.join(__dirname, "..", "VALIDATION.md"), "utf8");
  const t = tally(parseLog(md));
  assert.strictEqual(t.reached, 0);
  assert.strictEqual(t.decision.status, "open");
});

test("below base of 40 reached stays open", () => {
  const t = tally(parseLog(doc(many(39, { w: "ja", t: "Verein", s: "ja", c: "ja" }))));
  assert.strictEqual(t.decision.status, "open");
});

test("PASS when all thresholds met", () => {
  const rows = [...many(10, { w: "ja", t: "Verein" }), ...many(3, { s: "ja" }), row({ c: "ja" }), ...many(26, {})];
  const t = tally(parseLog(doc(rows)));
  assert.strictEqual(t.reached, 40);
  assert.strictEqual(t.decision.status, "PASS", JSON.stringify(t));
});

test("free tier does not count as paid", () => {
  const rows = [...many(10, { w: "ja", t: "kostenlos" }), ...many(3, { s: "ja" }), row({ c: "ja" }), ...many(26, {})];
  const t = tally(parseLog(doc(rows)));
  assert.strictEqual(t.paidTier, 0);
  assert.strictEqual(t.decision.status, "AMBIGUOUS");
});

test("AMBIGUOUS with 4–9 entries", () => {
  const t = tally(parseLog(doc([...many(6, { w: "ja", t: "Pro" }), ...many(34, {})])));
  assert.strictEqual(t.decision.status, "AMBIGUOUS");
});

test("FAIL with fewer than 4 entries", () => {
  const t = tally(parseLog(doc([...many(3, { w: "ja" }), ...many(37, {})])));
  assert.strictEqual(t.decision.status, "FAIL");
});

test("FAIL when most responses are 'only if free'", () => {
  const t = tally(parseLog(doc([...many(21, { f: "ja" }), ...many(5, { w: "ja", t: "Pro" }), ...many(14, {})])));
  assert.strictEqual(t.decision.status, "FAIL");
});

test("unreached rows are not counted as reached", () => {
  const t = tally(parseLog(doc([row({ r: "nein" }), row({})])));
  assert.strictEqual(t.reached, 1);
});

test("price answers are collected", () => {
  const t = tally(parseLog(doc([row({ p: "ab 60 €" })])));
  assert.deepStrictEqual(t.priceAnswers, ["ab 60 €"]);
});

test("replaceTally rewrites only the tally section", () => {
  const md = doc([row({})]) + "\n## After\n\nkeep me\n";
  const out = replaceTally(md, render(tally(parseLog(md))));
  assert.ok(out.includes("- Reached: 1 / 40"));
  assert.ok(!out.includes("- old"));
  assert.ok(out.includes("## After\n\nkeep me"));
  assert.ok(out.includes("## Log"));
});

console.log(`\n${n} tally tests passed`);
