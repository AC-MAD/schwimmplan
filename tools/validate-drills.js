#!/usr/bin/env node
/* Validates all drill files against schema/drill.schema.json (no dependencies; supports the subset of JSON Schema used there).
   Usage: node tools/validate-drills.js   → exit code 0 = OK */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const schema = JSON.parse(fs.readFileSync(path.join(ROOT, "schema/drill.schema.json"), "utf8"));
const files = ["drills.json"].concat(fs.readdirSync(path.join(ROOT, "drafts")).filter((f) => /^drills-entwurf-\d+\.json$/.test(f)).map((f) => "drafts/" + f));
const errors = [];
const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);
function checkProp(id, key, v, s) {
  const err = (m) => errors.push(id + "." + key + ": " + m);
  if (s.enum && !s.enum.some((e) => e === v)) return err("not in " + JSON.stringify(s.enum));
  if (s.type) { const t = [].concat(s.type); if (!t.includes(typeOf(v)) && !(t.includes("number") && typeof v === "number")) return err("type " + typeOf(v) + " ≠ " + t); }
  if (typeof v === "string") {
    if (s.minLength && v.length < s.minLength) err("too short");
    if (s.pattern && !new RegExp(s.pattern).test(v)) err("pattern");
  }
  if (typeof v === "number") {
    if (s.minimum !== undefined && v < s.minimum) err("< minimum");
    if (s.maximum !== undefined && v > s.maximum) err("> maximum");
  }
  if (Array.isArray(v)) {
    if (s.minItems && v.length < s.minItems) err("too few items");
    if (s.maxItems && v.length > s.maxItems) err("too many items");
    if (s.uniqueItems && new Set(v).size !== v.length) err("duplicate items");
    if (s.items) v.forEach((x, i) => checkProp(id, key + "[" + i + "]", x, s.items));
  }
}
const seen = new Set();
let n = 0;
for (const f of files) {
  for (const d of JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"))) {
    n++;
    const id = (d.id || "?") + "@" + f;
    for (const r of schema.required) if (!(r in d)) errors.push(id + ": missing " + r);
    for (const k of Object.keys(d)) {
      if (!schema.properties[k]) { if (schema.additionalProperties === false) errors.push(id + ": unknown field " + k); continue; }
      checkProp(id, k, d[k], schema.properties[k]);
    }
    if (d.age_min != null && d.age_max != null && d.age_min > d.age_max) errors.push(id + ": age_min > age_max");
    if (d.hamza_checked !== true && d.status !== "Entwurf – fachlich zu prüfen") errors.push(id + ": unchecked drill must stay draft");
    if (seen.has(d.id)) errors.push(id + ": duplicate id");
    seen.add(d.id);
  }
}
if (require.main === module) {
  console.log(errors.length ? errors.join("\n") : "OK: " + n + " drills in " + files.length + " files match schema v2");
  process.exit(errors.length ? 1 : 0);
}
module.exports = { errors, count: n, files };
