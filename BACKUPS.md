# Backups

Before any change to the website, a backup is saved as a branch named `backup/<date>-<what>`.
The live site only uses the `main` branch, so backups never change what you see.

To restore one, ask Claude: "restore the <name> backup". Claude copies that backup's files back onto `main`
as a new change, so the restore can itself be undone.

The Google Apps Script code is backed up by Apps Script itself: every deploy is a numbered version
(Deploy → Manage deployments → pencil → Version). Restoring means picking the older version there.

| Backup branch | Saved | What it is | Apps Script versions at the time |
|---|---|---|---|
| backup/2026-11-27-live-launch | Nov 27, 2026 | Hub launched; both apps connected | Rentals v3, Calculator v4 |
| backup/2026-11-27-1307-before-ui-overhaul | Nov 27, 2026 | Old look, just before the new card-style redesign | Rentals v3, Calculator v4 |
| backup/2026-11-27-1330-before-map-redesign | Nov 27, 2026 | Card-style look, before the map-first rental search (price pins, results sheet, filter screen) | Rentals v3, Calculator v4 |
| backup/2026-11-27-1725-before-jenni-fix-rent-handoff | Nov 27, 2026 | Map-first rental search, before the Colors switch fix and the rent → calculator button | Rentals v3, Calculator v4 |
| backup/2026-11-27-1742-before-will-green | Nov 27, 2026 | Before Will mode turned the buttons green (they were black) | Rentals v3, Calculator v4 |
| backup/2026-11-27-1940-before-gauge-colors | Nov 27, 2026 | Before the Budget health gauge and bars followed the Will/Jenni colors | Rentals v3, Calculator v4 |
| backup/2026-11-27-2340-before-card-mode | Nov 27, 2026 | Before the swipe card mode in Rental search | Rentals v3, Calculator v4 |
| backup/2026-11-28-0857-before-swipe-direction | Nov 28, 2026 | Before swiping right = next card, left = previous | Rentals v3, Calculator v4 |
| backup/2026-11-28-0901-before-smoother-swipe | Nov 28, 2026 | Before the carousel-style card slide | Rentals v3, Calculator v4 |
| backup/2026-11-28-0907-before-bottom-bar-per-app | Nov 28, 2026 | Before the bottom bar showed only the current app's screens | Rentals v3, Calculator v4 |
| backup/2026-11-29-1408-before-swipe-touch-fix | Nov 29, 2026 | Before the fix for phone swipes going backwards | Rentals v3, Calculator v4 |
| backup/2026-11-29-1416-before-deck-reveal | Nov 29, 2026 | Before the deck-style swipe (card thrown off, next one revealed underneath) | Rentals v3, Calculator v4 |
| backup/2026-11-30-2232-before-swipe-flip | Nov 30, 2026 | Before pushing the card left = next place | Rentals v3, Calculator v4 |
| backup/2026-11-30-2238-before-remove-swipe-labels | Nov 30, 2026 | Before the Next/Back swipe labels were removed | Rentals v3, Calculator v4 |
| backup/2026-11-30-2250-before-email-photos | Nov 30, 2026 | Before listing photos from the Zillow alert emails | Rentals v3, Calculator v4 |
| backup/2026-12-03-1322-before-multi-type-filter | Dec 3, 2026 | Before picking several property types at once | Rentals v4, Calculator v4 |
| backup/2026-12-03-2327-before-remove-gone-button | Dec 3, 2026 | Before the No longer available button was removed | Rentals v4, Calculator v4 |
| backup/2026-12-03-2332-before-saved-filters | Dec 3, 2026 | Before filters were remembered after a refresh | Rentals v4, Calculator v4 |
| backup/2026-12-03-2336-before-compact-cards | Dec 3, 2026 | Before the swipe cards were made to fit without scrolling | Rentals v4, Calculator v4 |
| backup/2026-12-03-2343-before-card-no-gap | Dec 3, 2026 | Before the dead space on swipe cards was removed | Rentals v4, Calculator v4 |
| backup/2026-12-04-0005-before-spending-app | Dec 4, 2026 | Before the Spending app was added | Rentals v4, Calculator v4 |
| backup/2026-12-05-2250-before-personal-finances-rename | Dec 5, 2026 | Before renaming Spending to Personal Finances | Rentals v4, Calculator v4, Spending v1 |
| backup/2026-12-05-2255-before-card-photo-fix | Dec 5, 2026 | Before fixing card photos on desktop | Rentals v4, Calculator v4, Spending v1 |
| backup/2026-12-05-2300-before-desktop-stats-spacing | Dec 5, 2026 | Before fixing the desktop stats tiles and list/map spacing | Rentals v4, Calculator v4, Spending v1 |
| backup/2026-12-05-2310-before-calc-answer-unstick | Dec 5, 2026 | Before stopping the calculator answer box from following the page on desktop | Rentals v4, Calculator v4, Spending v1 |
| backup/2026-12-05-2330-before-finance-accounts | Dec 5, 2026 | Before adding account sign-in (Firebase) to Personal Finances | Rentals v4, Calculator v4, Spending v1 (passcode) |
| backup/2026-12-09-2345-before-link-bank-ux | Dec 9, 2026 | Before the Rocket Money–style "Link your bank" flow | Rentals v4, Calculator v4, Spending v2 |
| backup/2026-12-17-1040-before-sheet-over-nav | Dec 17, 2026 | Before putting the phone pop-up sheets above the bottom nav | Rentals v4, Calculator v4, Spending v2 |
| backup/2026-12-17-1235-before-redfin-link-fix | Dec 17, 2026 | Before fixing broken Redfin links | Rentals v4, Calculator v4, Spending v2 |
| Apps Script version 5 (Marietta Rentals) | Dec 17, 2026 | Rentals backend saved as version 5 before the Redfin link fix in the email importer | Rentals v5 |
| backup/2026-12-24-1750-before-dashboard-hearts | Dec 24, 2026 | Before renaming the hub to App Dashboard and the heart-only color button | Rentals v5, Calculator v4, Spending v2 |
| backup/2026-12-24-1832-before-single-heart | Dec 24, 2026 | Before making the color button a single heart | Rentals v5, Calculator v4, Spending v2 |
| backup/2026-12-24-1840-before-shared-heart-effects | Dec 24, 2026 | Before giving every app the calculator's heart-button effects | Rentals v5, Calculator v4, Spending v2 |
| backup/2026-12-25-1450-before-nav-fit | Dec 25, 2026 | Before making the bottom bar fit on phones | Rentals v5, Calculator v4, Spending v2 |
| backup/2026-12-27-1130-before-fitness-app | Dec 27, 2026 | Before adding the Fitness app | Rentals v5, Calculator v4, Spending v2 |
| Apps Script version 3 (Home Spending) | Dec 27, 2026 | Spending backend v2 kept in Apps Script history; v3 adds the Fitness food log | Spending v3 |
| backup/2026-12-27-1210-before-recipe-import | Dec 27, 2026 | Before adding recipe import from a link | Spending/Fitness backend v3 |
| Apps Script version 4 (Home Spending) | Dec 27, 2026 | v3 kept in Apps Script history; v4 adds recipe import from a link | Spending/Fitness v4 |
| backup/2026-12-27-1250-before-spending-pie | Dec 27, 2026 | Before adding the Bar/Pie switch to Personal Finances | Spending/Fitness v4 |
| backup/2026-12-27-1255-before-apps-grid | Dec 27, 2026 | Before adding the List/Grid switch on the dashboard | Spending/Fitness v4 |
| backup/2026-12-27-1420-before-calc-sync | Dec 27, 2026 | Before syncing the rent calculator's bills from Personal Finances | Spending/Fitness v4 |
| backup/2026-12-27-2030-before-edit-recipe-ingredients | Dec 27, 2026 | Before making imported recipes' ingredients editable | Spending/Fitness v4 |
| backup/2026-12-27-2200-before-pace-chart-payday | Dec 27, 2026 | Before the Rocket Money-style spending line and payday countdown | Spending/Fitness v4 |
| backup/2026-12-27-2205-before-cleaner-bars-pie | Dec 27, 2026 | Before cleaner bar chart and rounded donut | Spending/Fitness v4 |
| backup/2026-12-27-2205-before-squarer-pie | Dec 27, 2026 | Before squarer donut sections | Spending/Fitness v4 |
| backup/2026-12-27-2210-before-pie-overlap-fix | Dec 27, 2026 | Before fixing donut sections overlapping | Spending/Fitness v4 |
| backup/2026-12-27-2220-before-spending-page | Dec 27, 2026 | Before turning Bills into a Rocket Money-style Spending page | Spending/Fitness v4 |
| backup/2026-12-27-2230-before-spending-header-restyle | Dec 27, 2026 | Before Rocket Money-style Spending header | Spending/Fitness v4 |
| backup/2026-12-27-2240-before-coming-up-calendar | Dec 27, 2026 | Before Coming up calendar on Spending page | Spending/Fitness v4 |
| backup/2026-12-27-2320-before-income-page | Dec 27, 2026 | Before separate Income page | Spending/Fitness v4 |
| backup/2026-12-29-2310-before-fitness-calendar | Dec 29, 2026 | Before Fitness calendar page | Spending/Fitness v4 |
| backup/2026-12-30-1215-before-recent-frequent-foods | Dec 30, 2026 | Before recent, most-used and scanned foods in the picker | Spending/Fitness v4 |
| Apps Script Home Spending Version 5 | Dec 30, 2026 | v5 most used foods (code bd7d7139); previous Version 4 code 2161df9c is the rollback | Redeploy Version 4 |
| backup/2026-12-30-1230-before-foods-recipes-merge | Dec 30, 2026 | Before merging Foods and Recipes into one page | Spending/Fitness v5 |
