# Trippie

A mobile-first, five-day Penang companion in English and Bahasa Indonesia. Uses React, TypeScript, Vite, Tailwind, MapLibre, Motion, Lottie, Zustand and Dexie.

## Local development

Use Node 24 and enable pnpm with `corepack enable pnpm`. Run `pnpm install --frozen-lockfile` then `pnpm dev`. Vite listens on all interfaces. On a trusted network, open the Network URL printed by Vite from another device.

Serve the production output from `pnpm build` at the root of an HTTPS origin. Chrome's install action or Safari's Add to Home Screen opens the standalone app. Location needs a secure context and browser permission.

## Using the sample

The trip starts on the first visit's Penang date. Select the dates under Penang to move all five days. Open the place list on mobile to see the date control. The map's layers button shows the legend, and the route button joins daily stops in time order. These lines show sequence only. Directions opens Google Maps.

Choose a place to schedule it. The circle marks a check-in and the activity card opens the editor. Deleting a scheduled item also removes its linked spending. The estimated costs, hotel payment, budget and IDR per MYR rate are sample values. Enter actual costs when paid, including zero for a free visit. Estimates for unpaid items contribute to projected spending.

Data stays in IndexedDB in this browser profile. Clearing site data deletes edits. There is no account, cloud sync or offline map download. An internet connection is required. Browser geolocation is requested only from the location button.

## Verification

- `pnpm test` checks totals, dates, catalog bounds and itinerary references.
- `pnpm exec playwright install --with-deps chromium` prepares the test browser.
- `pnpm e2e` runs the responsive Chromium flows.
- `pnpm build` checks TypeScript and creates the production bundle.

## Content

The basemap adapts OpenFreeMap Liberty with OpenMapTiles and OpenStreetMap contributors. Wikimedia Commons photos are resized and cropped for cards. The photo credit in each destination opens its file page with the author and license. Category graphics identify entries without a verified photo. Estimates and opening arrangements can change. Confirm details with the venue before travelling.
