# Validation: SchwimmPlan

**Window:** 14 days from when the link is first shared. Likely contact periods are about 18–22 Dec and 12–25 Jan, because of school holidays.
**Hard decision date:** 31 Jan 2027
**Hamza's time budget during exams:** at most 1 hour total, plus conversations at trainings he attends anyway.

## Signals (strongest first)

1. A club or Ortsgruppe states **in writing** that it would consider the €49 Vereinslizenz.
2. An instructor uses printed demo cards **in a real session** and gives feedback.
3. A waitlist email with role, tier, and whether they'd pay themselves or through the club.
4. An answer to "Ab welchem Preis zu teuer?" ("At what price would it be too expensive?").
5. Unique visitors, from GitHub repo → Insights → Traffic. This is cookie-free, covers 14 days, and only exists once Pages is on.

## Thresholds

Base: at least 40 targeted people actually reached.

- **PASS:** all of these:
  - ≥10 waitlist entries, with ≥5 choosing a paid tier
  - ≥3 real-session uses
  - ≥1 written club-interest statement
- **AMBIGUOUS:** 4–9 entries, or no club interest. Run one iteration only (a "Seepferdchen/Anfängerkurs" plan pack), give it another 14 days, then decide for good.
- **FAIL:** fewer than 4 entries, or most responses are "we have free material" or "only if it's free". Kill it.
- **Doesn't count:** likes, "cool idea", visits without a waitlist entry.

## Channels (no spam)

1. **Own club's instructor team, in person at training.**
   - Ask the lead first.
   - No posts in the club WhatsApp group without the lead's OK.
   - Never use member lists.
2. **Übungsleiter course cohort and course leaders.** Message people individually. Post in a group only with the admin's OK.
3. **Swim-course leaders he knows personally** at neighbouring clubs, by direct message.
4. **Only after a signal from step 1:** one feedback post in one coach group, after checking its rules.
5. **Not fellow students.** They aren't buyers.

## Log

Yes/no cells: write `ja` (or `x`). Tier: leave empty or `kostenlos` if no paid tier. Run `npm run tally` to count, `npm run tally -- --write` to update the tally below.

| Date | Person / role (no full names) | Channel | Reached? | Demo seen? | Waitlist? | Tier | Pays: self/club | Used in session? | Written club interest? | Only if free? | Price "too expensive" | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | | |

## Interim tally

- Reached: 0 / 40
- Waitlist entries: 0 (paid tier: 0)
- Real-session uses: 0
- Written club interest: 0
- "Only if free" answers: 0
- Price "too expensive" answers: none yet
- Decision: open (base not reached (0/40))

