# Card design v2 (branch feature/card-design-v2)

The design uses no illustrations, works in black and white, uses system fonts only, and makes no external requests.

## A6 card

- **Header:**
  - A big drill number (from the ID, e.g. 01)
  - The title
  - Badges for phase, level and minutes. Level is shown as a fill pattern that survives B/W printing: beginner = white, mixed = hatched, advanced = black.
- **Body:**
  - Rows for group and material. Each piece of material has a checkbox to tick off before the session.
  - Ziel and Ablauf as labelled blocks.
- **Safety box:** a heavy left bar, a "⚠ SICHERHEIT" heading, and a frame. It's pinned to the bottom of the card.
- **Footer:** draft status, the supervision note and the ID.
- **No age badge:** the drill data has no age field, and I didn't want to invent age ranges. Once Hamza has checked the drills, an `alter` field can be added.

## A4 session sheet

- **Header:** "Stundenbild" plus the group, and a box for date, lanes, duration and number of drills. If the session runs over time, "(zu lang!)" appears.
- **Table:**
  - A big step number
  - A time window (e.g. 0–10) plus the minutes
  - The drill with its ID, phase and level badges, steps and material
  - A safety column with a heavy left bar
- **Footer fields:** attendance, helpers, a head count before and after, and "what went well / what to change".
- **Headings:** the plan uses an h2, not an h1, so the page keeps exactly one h1.

## Tests

`npm test` gives **110 passed, 0 failed, 1 skipped** (the review toggle isn't on this branch).

New checks:
- every card has its number, at least 3 badges including level, a safety box and the draft status
- no text overflows a card when printed
- card text is greyscale
- the A4 sheet has step numbers, time windows, the total and a safety column
