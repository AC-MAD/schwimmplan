# Drill schema v2 (branch feature/drill-schema-v2)

New **optional** fields on every drill. All of them are empty by default, and **no values were invented**.

| Field | Type | Default | Who sets it |
|---|---|---|---|
| `age_min`, `age_max` | integer or null | `null` (unknown) | Hamza, during his review |
| `visual_tags` | array of slugs (`a-z0-9-`) | `[]` | Hamza / later |
| `hamza_checked` | boolean | `false` | **Only** after Hamza's documented safety check |
| `risk_level` | `null` / `"niedrig"` / `"mittel"` / `"hoch"` | `null` (not assessed) | Hamza, during his review (INDEX-60 only lists keyword hits, not a risk assessment) |

- **Schema:** `schema/drill.schema.json`
- **Validation:** `npm run validate` (or `node tools/validate-drills.js`) checks all files in `drills.json` and `drafts/drills-entwurf-*.json`. Rules:
  - every field must be valid
  - IDs must be unique
  - `age_min ≤ age_max`
  - while a drill isn't checked, its status stays "Entwurf – fachlich zu prüfen"
- **UI:**
  - Badges for age, risk, "✓ geprüft" and tags only appear when a value is actually set.
  - Demo filter "Nur fachlich geprüfte Übungen": off by default. It shows the honest count (currently **0**) and, when switched on, the message "Noch keine Übung ist fachlich geprüft".
- **Tests:** `npm test` gives **117 passed, 0 failed, 1 skipped**. The test for "badges appear when values are present" uses a synthetic drill in memory only; nothing is written to the data.
- **Note:** d61–d72 (feature/content-gaps) don't have the new fields yet. They need adding before those branches are merged.
