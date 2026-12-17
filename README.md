# SchwimmPlan – Validierungs-MVP

This is a static German landing page and demo for testing whether there is demand for SchwimmPlan, a session builder plus printable drill cards for swim instructors.

**Status:** Test phase only. There are no payments, no checkout, no accounts and no backend. **GitHub Pages is OFF.**

## Files

| File | Purpose |
|---|---|
| `index.html` | German landing page: problem, how it works, planned prices (every price labelled "Geplanter Preis – noch nicht erhältlich, keine Zahlung möglich"), waitlist via mailto, FAQ |
| `demo.html` | Working builder:<br>• filters by phase, level and equipment<br>• add, remove and reorder drills<br>• total time against 45, 60 or 90 min, with warnings (over time, no warm-up, no cool-down)<br>• session details<br>• saves in localStorage only, with a clear button<br>• print an A4 plan, or A6 cards 4 per A4 page |
| `karten.html` | 6 print-ready sample cards (4 per A4 page) |
| `impressum.html`, `datenschutz.html` | **Placeholder drafts.** They must be filled in before Pages is enabled. |
| `drills.json` | The 12 sample drills. Every drill has the status "Entwurf – fachlich zu prüfen". |
| `drills.js` | Generated from `drills.json`, so the pages also work when opened directly as files (file://) |
| `app.js`, `style.css` | Logic and styles. Uses only system fonts. |
| `VALIDATION.md` | Thresholds and signal log |
| `kursplaene.html` | **Draft**, not linked: A4 print view of the 10 beginner course plans (data: `drafts/kursplaene-data.js`, generated with `python3 tools/build_data.py`) |

## Hard rules for this repo

- No external requests of any kind: no CDN, no Google Fonts, no analytics, no cookies, no embeds.
- `noindex,nofollow` on every page while validation is running.
- No payment, buy or checkout buttons. Nothing may suggest the product can be bought now.
- No association logos. Don't use the name of a rescue or swimming association in the product name. Don't copy official teaching or exam texts.
- No reference to the employer.

## After editing drills.json

Regenerate `drills.js`:

```
python3 -c "import json;d=json.load(open('drills.json'));open('drills.js','w').write('/* Automatisch aus drills.json erzeugt – nicht von Hand bearbeiten. */\nwindow.SCHWIMMPLAN_DRILLS = '+json.dumps(d,ensure_ascii=False,indent=1)+';\n')"
```

## Testing locally

Open `demo.html` directly in a browser. Or run `python3 -m http.server` and open http://localhost:8000.

## Enabling Pages later (only after the Impressum decision)

1. Replace every `[PLACEHOLDER]` in `impressum.html` and `datenschutz.html`.
2. Check that `support@chouifi.com` actually receives mail. Otherwise waitlist emails get lost.
3. In GitHub: Settings → Pages → Source "Deploy from a branch" → Branch `main`, folder `/ (root)` → Save.
4. **Note:** `ac-mad.github.io` currently 301-redirects to `https://www.chouifi.com/` (the user-site repo has a custom domain). A project site therefore serves at **`https://www.chouifi.com/schwimmplan/`**, so the Impressum address would appear under the chouifi.com domain. `https://ac-mad.github.io/schwimmplan/` only redirects there.
5. **Do not add a CNAME file** until DNS is set up (see below).

## Subdomain swim.chouifi.com (planned, NOT done)

These steps are blocked until the Namecheap login works again.

1. At Namecheap: add a CNAME record, with host `swim` and value `ac-mad.github.io.`
2. In the repo: Settings → Pages → Custom domain `swim.chouifi.com`. This creates the CNAME file.
3. Once the certificate is issued, enable "Enforce HTTPS".
4. Optionally, verify the domain under GitHub account settings → Pages to protect it from takeover.

## Known limitations

- **Card size:** A6 cards 4-up come out at about 93 × 137 mm, which is A6 minus the printer margin. True A6 at 105 × 148 mm would need borderless printing.
- **Content:** all 12 drills are drafts and must be checked by a qualified instructor before anything goes public.

© All rights reserved. This is not open-source licensed.
