# feature/integration-candidate

Built from `main` (ba707e3). It contains **only** the accessibility and SEO commits, replayed with cherry-pick:

- `a5a7dfe` ← a11y (2f91021 on feature/a11y-tests)
- `ee624de` ← SEO/guide pages (47bdd71 on feature/seo-content)

**Not included** (content risk, waiting on Hamza's safety check):

- feature/all60-review (review mode, d13–d60 in the demo)
- feature/content-gaps (d61–d72, changes to d32/d42/d60, the new phases "Aufwärmen an Land" and "Abschluss an Land")
- feature/kursplaene-print (session-plan print view)

**Conflict resolution** for the a11y commit (app.js, demo.html, style.css):

- Took the a11y version, then removed everything that belongs to review mode or content-gaps:
  - the review-box markup and `drafts/review-drills.js` in demo.html
  - the review CSS
  - the extra warm-up/cool-down phases in app.js
- The review logic in app.js stays **inactive**. It only switches on if `SP_REVIEW_DRILLS` is loaded, and it isn't loaded on this branch. Behaviour is identical to main.

**Tests:** `CHROME_PATH=… npm test` gives **105 passed, 0 failed, 1 skipped** (review toggle, not part of this branch).

**Unchanged:** noindex on all pages, Pages OFF, no CNAME, live drill data d01–d12. **Not merged to main.**
