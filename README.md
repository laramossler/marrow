# marrow

A field journal for the subtle body — tongue, digestion, energy, plants, protocols.

A quiet ledger. No streaks, no badges, no network. Everything lives in your browser.

## what's in here

- **today** — morning attendance: tongue note, Bristol stool selector, energy words, a line for anything else. Each day stands on its own; navigate prev/next freely.
- **protocols** — what you're tending. Tap a row to edit name, dose, cadence, day count. Toggle the circle to mark taken.
- **plants** — your materia medica. Tap a plant to open its page; add dated entries to its history as the relationship grows.
- **arc** — the long view. Bloodwork with sparklines, clinician notes, baselines, anchors (birth chart, human design).

Everything saves itself to `localStorage` automatically — no buttons to remember to press.

## running it

It's a static page. Any static server will do.

```sh
# python
python3 -m http.server 8765
# then open http://127.0.0.1:8765
```

Or deploy the folder to GitHub Pages / Netlify / Vercel / wherever — there's nothing to build.

For iPhone: open the deployed URL in Safari, then "Add to Home Screen" — it'll behave like a quiet app on your home screen.

## files

- `index.html` — entry point, loads React + Babel via CDN
- `marrow.css` — design tokens (palette, type, components)
- `app.jsx` — the whole application (~1k lines)

## the design

Designed in [Claude Design](https://claude.ai/design); the original design bundle and chat transcript are in the commit history if you want to see where the language came from.
