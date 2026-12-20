# Trippie

A mobile-first, collaborative Penang companion in English and Bahasa Indonesia. Uses React, TypeScript, Vite, Tailwind, MapLibre, Motion, Lottie, Zustand and Dexie.

## Local development

Use Node 24 and enable pnpm with `corepack enable pnpm`. Run `pnpm install --frozen-lockfile` then `pnpm dev`. Vite listens on all interfaces at port 6505 (http://localhost:6505). On a trusted network, open the Network URL printed by Vite from another device.

Serve the production output from `pnpm build` at the root of an HTTPS origin. Chrome's install action or Safari's Add to Home Screen opens the standalone app. Location needs a secure context and browser permission.

## Using the sample

The Budget route starts December 24, 2026 and ends December 26. Select the dates under Penang to change the trip name and range. Shortening a trip requires moving or deleting any entries outside the proposed range. Open the place list on mobile to see the date control. The map's layers button shows the legend, and each legend row switches that category's pins on and off. The route button joins daily stops in time order. These lines show sequence only. Small bus stop dots appear on the map when you zoom in; they are not listed as places. Directions opens Google Maps.

Choose a place to schedule it. Its card shows the photos found for it, with the author and license under each one, and the opening hours, website and phone where they are known. The circle marks a check-in and the activity card opens the editor. Deleting a scheduled item also removes its linked spending. The estimated costs, flight payment, budget and IDR per MYR rate are sample values. Enter actual costs when paid, including zero for a free visit. Estimates for unpaid items contribute to projected spending.

## Supabase and sharing

The first visit creates an anonymous Supabase identity and a private copy of the Budget route and Budget costs snapshot. The default itinerary is bundled with the application. Anyone with the app can see those defaults. Edits require membership. Trip ownership stays with the original browser profile. Clearing site data loses ownership. The legacy IndexedDB database stays separate.

Use Trips to switch or create trips. Choose Create invite link and share the link privately. Disabling a link prevents new joins. Removing an editor disables the link and removes that membership. Remote changes come through Realtime with an eight-second refresh backup. Conflicting saves reload the latest server version. Wait for the green sync indicator before closing. Internet access is required.

Configure the two browser values in the ignored local .env using .env.example. DATABASE_URL is for administration only. The shared instance uses a local Docker database connection. Keep port 5432 private. On redeploy preserve ENABLE_ANONYMOUS_USERS=true and append trippie to PGRST_DB_SCHEMAS in Dokploy's environment. The migration db/trippie.sql has already been applied, along with db/records.sql for the separate Advisor issue. The records rollback restores previous public privileges and must only be used deliberately.

## Verification

- `pnpm test` checks totals, dates, catalog bounds and itinerary references.
- `pnpm exec playwright install --with-deps chromium` prepares the test browser.
- `pnpm build && pnpm e2e` runs the responsive Chromium flows. These create anonymous test sessions and trips on the configured instance.
- `pnpm build` checks TypeScript and creates the production bundle.

## Content

The basemap adapts OpenFreeMap Liberty with OpenMapTiles and OpenStreetMap contributors. Mosque, bus stop and place detail data also come from OpenStreetMap contributors (ODbL). Place photos come from Wikimedia Commons and Openverse under licenses that allow reuse, are resized and stored in the app, and each one links to its source page with the author and license. Category graphics identify entries without a verified photo. Estimates and opening arrangements can change. Confirm details with the venue before travelling.
