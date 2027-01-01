# Pickle Pop Season 4 — Live Auction Website

A public live-auction dashboard with admin-only controls, built from the uploaded Season 4 response sheet, player photo ZIP and Pickle Pop logo.

## Included
- 35 player profiles, in the exact spreadsheet response order, with their supplied photos.
- Public team purse / squad dashboards, player directory and auction history.
- Live current-player, highest-bid and leading-team display.
- Team-wise maximum bid calculation that reserves base prices for unfilled roster slots.
- Admin email/password sign-in and admin-only auction updates.
- Supabase Realtime updates for connected viewers.
- Pickle Pop black / neon blue / neon pink visual theme.

## Important roster and pricing note
The response sheet has two players whose category is `Never played before`. Your auction rules currently define only Intermediate and Beginner slots/prices. These two entries are deliberately not eligible for sale in the app until the organiser decides which roster category they belong to and updates that category in both `players.json` and `picklepop_players` in Supabase.

Captain base prices are not hard-coded because the ranking outcome is not present in the response sheet. The admin enters the applicable captain base price when bringing each captain to the auction block.

## 1. Connect Supabase
Use the Supabase project you already use for `our-expense-split` if you want to keep everything under the same account/project. This setup creates new tables with the `picklepop_` prefix and does not alter the existing expense tables.

1. Open Supabase → SQL Editor.
2. Run `supabase-schema.sql`.
3. In Supabase → Authentication → Users, create an email/password user for the auction organiser.
4. Copy that user's UUID.
5. In SQL Editor, run:
   ```sql
   insert into public.picklepop_admins(user_id)
   values ('PASTE-ADMIN-USER-UUID');
   ```
6. Open Project Settings → API. Copy the Project URL and anon/publishable key.
7. Open `app.js` and replace:
   - `PASTE_YOUR_SUPABASE_PROJECT_URL`
   - `PASTE_YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY`

   Use only the public anon/publishable key. Never put a service-role or secret key in browser code.

## 2. Set team names
The database starts with Team 1 to Team 6 and ₹50L purse each. Rename them in Supabase Table Editor → `picklepop_teams` → `name`. You can also update the names using SQL:
```sql
update public.picklepop_teams set name='Your Team Name' where team_no=1;
```
Repeat for all six teams.

## 3. Publish on Vercel
1. Create a new GitHub repository, for example `pickle-pop-season-4-auction`.
2. Upload the contents of this folder to the repository root.
3. In Vercel, choose Add New → Project and import that repository.
4. Framework preset: Other. Build command: leave blank. Output directory: `.` (root).
5. Deploy. Vercel will provide a public URL that can be shared with all participants.

This is a static frontend and does not need a server-side service key. Supabase handles authentication, data storage, row-level security and realtime.

## 4. Run the auction
1. Open the public website.
2. The organiser opens Admin control room → Admin login and signs in.
3. Select a player and enter their base price. For captains, enter the base price determined by the captain ranking (17L, 15L, 13L, 11L, 9L or 7L).
4. Click Bring to auction.
5. When a bid is accepted, select the leading team and enter the next permitted bid. The app enforces 0.5L increments below 10L and 1L increments from 10L onward, and checks that the bid does not exceed that team's maximum.
6. To close the player, choose the winning team and final amount, then click Mark SOLD. The server validates the roster slot, purse and reserved minimum budget before saving.
7. Click Mark UNSOLD if no team buys the player. Unsold players remain available to bring back later.

## Maximum bid calculation
For a team and the current player, the app calculates:

**Maximum bid = remaining team purse − minimum base-price reserve for the team's other unfilled slots after adding the current player.**

Roster requirements used:
- 2 Intermediate boys (including the captain)
- 1 Beginner boy
- 1 Intermediate girl
- 2 Beginner girls

The database sale function repeats the important budget and roster checks server-side. The client-side maximum is a guide; the server-side validation is authoritative.

## Security
- Public users can read team, player, sale and auction-state information.
- Only a signed-in user listed in `picklepop_admins` can update auction state or mark unsold players.
- Sales are recorded through a database function that checks admin membership, player slot, team purse and reserved minimum budget.
- Never expose the Supabase service-role key in `app.js` or any public file.

## Current scope / limitations
- This build supports one auction organiser account and public viewers.
- Team names can be edited in Supabase Table Editor.
- The admin manually enters each accepted bid; the website broadcasts it live. It is not an automatic bid paddle system.
- Captain ranking and captain-to-team allocation are entered by the organiser during the auction.
