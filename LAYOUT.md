# Mobile and tablet check (branch feature/merge-prep)

Checked in headless Chrome at **360 / 768 / 1024 px** on index, demo (with a plan), karten and the 3 guide pages.

## Already fine (no change needed)
- **No horizontal scrolling** on any page at any width.
- Cards and the A4 sheet are print layouts and aren't affected.

## Actually broken, now fixed
| Problem (before) | Fix |
|---|---|
| Small buttons ("+ Zum Plan", ↑/↓, Entfernen, Filter zurücksetzen) were only **35 px** tall | At ≤1024 px or on touch screens, buttons are at least 44 px tall and ↑/↓ at least 44 px wide |
| Dropdowns were 40 px tall | At least 44 px |
| Links in the nav and footer, and the logo, were only **17–28 px** tall | inline-flex with a minimum height of 44 px; the nav wraps onto a second line |
| FAQ `summary` rows were 24 px tall | At least 44 px |
| "Nur geprüfte" checkbox was 13×13 px | 22 px checkbox inside a label at least 44 px tall (the whole label is the tap target) |
| At 360 px the session fields were two columns and cut off their placeholder text | Single column at ≤480 px |

## Tests
New checks for each width and page: no horizontal scrolling, and tap targets of at least 44 px. Under WCAG 2.5.8, links inside running text (sentences and list items) are exempt.

`npm test` gives **153 passed, 0 failed, 1 skipped**. Before this change it was 117 passed; the new layout checks add 36.

Validator: **72 drills in 4 files** (previously 60 in 3). The extra file is `drafts/drills-entwurf-4.json`, d61–d72 from feature/content-gaps. It has the new fields, all left empty, and it is **not linked in the UI**.
