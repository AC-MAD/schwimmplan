# Port: Lineage-A-Sicherheitsfixes d32 / d42 / d60 → Lineage B

**Status: ENTWURF – Hamza-Check erforderlich. Nicht gemergt, nicht live (Pages bleibt AUS).**

Quelle: Commit `55c5eff` (Branch `feature/content-gaps`, Lineage A).
Ziel: Branch `port/lineage-a-safety-d32-d42-d60`, abgezweigt von `main` @ `90527f4` (Lineage B).

Übernommen wurden nur die Felder `titel`, `phase`, `material`, `ziel`, `ablauf`, `sicherheit` – wortgleich aus Lineage A.
Die Schema-v2-Felder (`age_min`, `age_max`, `visual_tags`, `risk_level`) bleiben unverändert, `hamza_checked` bleibt `false`, `status` bleibt „Entwurf – fachlich zu prüfen“.

| Drill | Vorher (Lineage B) | Nachher (aus Lineage A) | Sicherheitsrelevante Änderung |
|---|---|---|---|
| d32 | Schatzsuche – alle tauchen gleichzeitig | Schatz-Staffel (Teamspiel) | Nur **ein Kind pro Team** in einer klar abgegrenzten stehtiefen Zone; Kiste/Eimer als Material |
| d42 | Rückengleiten mit Nudel | Rücken-Beinschlag mit Nudel | Zusätzlich „Wandabstand ansagen“; Knie unter Wasser |
| d60 | Ausschwimmen Rücken & Dehnen **am Rand** (Rutschgefahr) | Cool-down **an Land** | Dehnen nur auf trockenem, rutschfestem Boden; Auskühlen beachten; Kinder zählen |

Folgeänderungen (nötig, damit d60 als Abschluss erkannt wird):
- `app.js`: Phase „Abschluss an Land“ zählt als Cool-down, „Aufwärmen an Land“ (d6x aus drills-entwurf-4) als Aufwärmteil.
- `drafts/kursplaene-anfaenger.json`, `drafts/KURSPLAENE.md`: Titel d32 umbenannt; `drafts/kursplaene-data.js` neu erzeugt (`python3 tools/build_data.py`).

Nicht übernommen: Rest von `55c5eff` (d61–d72, INDEX-72, build_data-Glob) – liegt auf Lineage B bereits in anderer Form vor.

## Hamza-Check (bitte abhaken)
- [ ] d32 Ablauf/Sicherheit fachlich ok (Ü-Leiter-Sicht, Gruppengröße)
- [ ] d42 ok
- [ ] d60 ok – oder lieber im Wasser lassen?
- [ ] Danach erst `hamza_checked: true` setzen (in eigenem Commit)
