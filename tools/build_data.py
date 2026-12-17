#!/usr/bin/env python3
"""Regenerates the JS data files from the JSON sources (no network access).
Usage: python3 tools/build_data.py   (from the repo root)"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
S = "Entwurf – fachlich zu prüfen"
base = json.loads((R / "drills.json").read_text())
d2 = json.loads((R / "drafts/drills-entwurf-2.json").read_text())
d3 = json.loads((R / "drafts/drills-entwurf-3.json").read_text())
plans = json.loads((R / "drafts/kursplaene-anfaenger.json").read_text())
alld = base + d2 + d3
ids = [d["id"] for d in alld]
assert len(ids) == len(set(ids)), "duplicate drill IDs"
assert all(d.get("sicherheit") and d.get("status") == S for d in alld), "safety note/status missing"
known = set(ids)
for e in plans["einheiten"]:
    assert sum(b["min"] for b in e["ablauf"]) == e["dauer"], e["titel"]
    for b in e["ablauf"]:
        assert "drill" not in b or b["drill"] in known, b
def w(path, body):
    (R / path).write_text(body, encoding="utf-8"); print("written:", path)
w("drills.js", "/* Automatisch aus drills.json erzeugt – nicht von Hand bearbeiten. */\nwindow.SCHWIMMPLAN_DRILLS = " + json.dumps(base, ensure_ascii=False, indent=1) + ";\n")
w("drafts/kursplaene-data.js", "/* Generated from drafts/*.json – NOT LIVE, " + S + " */\nwindow.SP_ALL_DRILLS = " + json.dumps(alld, ensure_ascii=False) + ";\nwindow.SP_KURS = " + json.dumps(plans, ensure_ascii=False) + ";\n")
if (R / "drafts/review-drills.js").exists() or "--review" in __import__("sys").argv:
    w("drafts/review-drills.js", "/* Generated – REVIEW ONLY, not validated: d13–d60, " + S + " */\nwindow.SP_REVIEW_DRILLS = " + json.dumps(d2 + d3, ensure_ascii=False) + ";\n")
print("ok:", len(alld), "drills,", len(plans["einheiten"]), "units")
