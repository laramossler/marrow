# marrow

A field journal for the subtle body — tongue, digestion, energy, plants, protocols.

A quiet ledger. No streaks, no badges. Data lives in your Supabase project; only you can see it (row-level security gates every read and write).

## the screens

- **today** — morning attendance: tongue note, Bristol stool selector, energy words, a line for anything else. Navigate prev / next freely. Below it, a "this week" synthesis: energy tally + seven-day attendance.
- **protocols** — the things you're tending. Tap the circle to toggle taken; tap any text to edit in place; add and remove rows.
- **plants** — your own materia medica. Tap a plant to open its page; add dated history entries as the relationship grows. Edit everything (name, latin, properties, quote, history).
- **arc** — the long view. Bloodwork with sparklines, clinician notes, baselines, anchors (birth chart, human design). All editable; add and remove.

## one-time setup

1. **Run the schema in Supabase.** Open your project's SQL editor and paste in [`supabase/schema.sql`](./supabase/schema.sql). Run it once. It creates the tables and RLS policies that scope every row to its owner.

2. **Allow magic-link redirects.** In Supabase: *Authentication → URL Configuration*. Add the URL where Marrow will be served (e.g. `https://laramossler.github.io/marrow/` for GitHub Pages, or `http://localhost:8765` for local) to the **Redirect URLs** list. Confirm the email template is enabled.

3. **Serve the static files.** Any static host works.

   ```sh
   # local
   python3 -m http.server 8765
   # then open http://127.0.0.1:8765

   # or deploy this folder to GitHub Pages, Netlify, Vercel — nothing to build.
   ```

4. **Open the page.** The first screen will ask for your **Project URL** and **anon public key** (both are in *Settings → API* in your Supabase dashboard). They save to your browser's localStorage and never leave it — the anon key is meant to be a client-side key, and RLS keeps your rows yours.

5. **Sign in.** Enter your email; Supabase sends a one-tap link. Click it on the device you want signed in. On first sign-in your tables get seeded with sensible defaults (the Marshmallow plant, the design's example protocols, etc.) — edit or delete freely.

To use on iPhone: open the deployed URL in Safari → Share → **Add to Home Screen**.

## files

- `index.html` — entry point, loads React + Babel + supabase-js via CDN
- `marrow.css` — design tokens and shared components
- `app.jsx` — the whole application
- `supabase/schema.sql` — the migration to run once in your Supabase SQL editor

## privacy

Your Supabase URL and anon key are stored only in your browser's localStorage on this device. Use *sign out* (bottom of the **arc** screen) to clear the auth session; use the small "change supabase connection" link on the sign-in screen to forget the URL / key entirely.

Every table has row-level security: each row is keyed by `user_id`, and policies only let `auth.uid() = user_id` read or write. Your data is fully isolated even on a shared project.

## the design

Designed in [Claude Design](https://claude.ai/design); the original design bundle and chat transcript live in the commit history.
