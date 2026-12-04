# ماتشات الشلة

A mobile-first, RTL, Egyptian-Arabic web app for tracking your group's 5-a-side matches, players, pitches and referees.

## Files
| File | What it is |
|---|---|
| `index.html` | Page shell (fonts and Supabase client from CDN) |
| `styles.css` | "Night match under the floodlights" theme |
| `app.js` | Football section, shared people, forms, shirts and badges, stats |
| `domino.js` | Dominoes section (pairs 2 vs 2): sessions, stats, pairs, head to head, daily receipts |
| `config.js` | Your Supabase URL and anon key. **Leave it empty for demo mode** |
| `manifest.webmanifest`, `sw.js`, `icons/` | Makes it an installable app that works offline (PWA) |
| `schema.sql` | Tables, validation rules, admin-only write rules (RLS), realtime |

## Try it now (demo mode)
With `config.js` empty, the app runs on sample data stored in your browser. Use the **"جرّب كمشاهد"** button to see the viewer experience.

```bash
cd matchat-elshella && python3 -m http.server 8080
```
Then open http://localhost:8080

## Go live with Supabase (free tier is enough)
1. Create a project at supabase.com.
2. In **SQL Editor**, paste and run all of `schema.sql`.
3. Add the group (also in the SQL Editor):
   ```sql
   insert into public.members (email, role) values
     ('captain@example.com','admin'),
     ('friend1@example.com','viewer');
   ```
4. **Authentication → URL Configuration:** set the Site URL to where you host the app.
5. **Project Settings → API:** copy the Project URL and the `anon` key into `config.js`.
6. Host the folder on any static host (Netlify drop, GitHub Pages, Vercel, Cloudflare Pages).

Members sign in with an email magic link. Anyone not in `members` sees "مش متسجل في الشلة".

## How the rules are enforced
- **Permissions live in the database.** Row Level Security lets members read and only `admin` insert, update or delete. A viewer who calls the API directly still gets rejected, and the app shows "التعديل للأدمن بس".
- **The database also checks the data:** hex colours only, `data:image` photos up to about 150 KB, max 2 fans (3 for the captain), `pos1 ≠ pos2`, shirt numbers of up to 3 digits.
- **Stats are never stored.** W/D/L, points, clean sheets, MOTM, matches refereed, favourite pitch and form are all calculated from `matches`.
- **Deleting a player or pitch keeps old matches.** Those entries show as "لاعب محذوف".
- **Live updates** come through Supabase Realtime. Changes appear for everyone without a reload.

## Install it as an app on your phone
The site must be hosted on **https** (Netlify, GitHub Pages, Vercel and Cloudflare all give you that).
- **Android (Chrome):** tap the gold **"📲 نزّل الأبلكيشن"** button at the top, or use Chrome menu → *Install app*.
- **iPhone (Safari):** tap the same button for steps, or use Share ⬆️ → *Add to Home Screen*.

It opens full-screen with its own icon. If the internet is down, it shows the last loaded data (editing needs internet).

### Want a real APK or a Play Store listing?
After hosting, paste the site URL into **pwabuilder.com** → *Package for stores* → Android. It generates a signed APK/AAB from this same app with no code changes. Publishing on Google Play needs a one-time $25 developer account.

## الدومنة (Part 2)
- Switch between **الكورة / الدومنة** in the header. **Each game has its own players list** (football players and domino players are separate). Domino players have a photo, name, nickname and up to 10 famous quotes.
- **Main flow:** "+ قعدة جديدة" → choose who's present → pick the pairs → one tap on the winning pair per game. Then "نفس الثنائيات" or "بدّل الشركا", "تراجع عن آخر جيم", and "خلّص القعدة" (summary, star of the session, and each player's receipt).
- **Already ran the old `schema.sql`?** Run the new one again. It's safe to re-run: it only adds the new columns, tables and rules.
- **ريسيت اليوم:** a shop-style receipt per player for each day (from the session summary, or the "🧾 ريسيت اليوم" button on a day in الجيمات). "حفظ كصورة" makes a PNG to share on WhatsApp. If the phone blocks the download, the image appears under the receipt to long-press and save, or take a screenshot. Viewers can open receipts too.
