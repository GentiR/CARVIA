# CARVIA — Drive beyond.

A React and TypeScript rental frontend. The development server runs a labeled browser demo by default. No customer accounts, rental agreements, email delivery or payment processing are created outside this demo.

## Local development

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and open the local URL printed by Vite. The root redirects to `/cars`.

Use **guest@carvia.example** and **Drive2026** for the seeded demo customer. Alternatively, register with fictional information. Try the BMW, add either extra service, continue to checkout, choose cash or bank transfer, then log in. Cash shows the amount due on pickup. Bank transfer stays pending. Card fields are a disabled preview and never collect payment details.

The demo keeps profile changes, licenses, passwords and uploaded profile photos in memory. Registration credentials reset on reload. The local demo session ID can remain in the tab or, with Remember Me, in browser storage. A reloaded custom session uses a generic demo profile. Favorites, cart items, preferences, booking fixtures and holds persist in the browser. Use a fresh browser context to start over. The mock recovery fixture at `/reset-password?token=sample-reset` is for the seeded account only. No email is sent. The contact form acknowledges a demo submission only.

Vehicle and office images are generated illustrations of sample inventory. The branches, contact details, rates and availability are fixtures. Leaflet loads OpenStreetMap tiles over the network. Set `VITE_TILE_URL` for an alternative compatible tile endpoint and adjust attribution for the chosen provider.

## Integration

- The production build defaults to HTTP. Set `VITE_API_BASE_URL` to the ASP.NET Core API root and `VITE_MOCK=false` for local integration. Explicitly setting `VITE_MOCK=true` builds the demo instead. Vite variables are public and must never contain secrets.
- `src/types.ts` defines proposed data contracts. `src/lib/api.ts` maps them to endpoints and sends cookies with requests. Replace the HTTP adapter with the generated client once OpenAPI is available. The frontend expects JSON, a null session for guests, and a null register response for verification-required signups. Configure the host to serve the SPA entry for page routes and keep API and legal-document paths separate.
- Server responsibilities include cookie authentication, CSRF defenses, authorization and ownership checks, customer data, secure uploads, invoice access and communication delivery. The server must validate the complete reservation, availability, fees, service eligibility, consent and payment state atomically, enforce idempotency keys and clear the server cart on success.
- The cart contains vehicle IDs, local start and end times and service IDs. The demo uses browser-local wall time, USD and daily rates. Agree on timezone and currency conventions with the API before launch. Quotes return priced lines, a total and a revision that changes whenever the quote changes. Reservation requests include the revision and an idempotency key. No client-calculated amount is submitted for settlement.
- Connect hosted payment fields or provider tokenization before enabling cards. Configure bank instructions, published terms and privacy documents, real contacts and branch data before release. Document uploads depend on the profile capability flag. Live chat and language selection are omitted pending integration.

## Code map

| Area | Location |
| --- | --- |
| Common shell, theme switcher and lazy routes | `src/app` |
| Shared controls and reservation summaries | `src/components` |
| All 15 customer screens, notifications and settings | `src/features` |
| Contracts, validation, date and price utilities | `src/types.ts`, `src/lib` |
| Demo adapter and fixtures | `src/mocks` |
| Client preferences and shopping state | `src/stores` |
| Design tokens, responsive layouts and themes | `src/styles` |

## Verification

Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e` and `npm run build`. Playwright starts a dedicated mock-mode dev server on loopback port 5187. Tests use installed Chrome by default. The supplied visual baselines target Windows Chrome at 1440 × 920 with a fixed clock. Use `PW_CHANNEL` to select another installed browser channel. Review screenshots before intentional regeneration with `npm run test:e2e -- --update-snapshots`.

Browser tests cover guest shopping, pricing, blocked dates, persistence, login, signup, checkout, booking management, profile and recovery flows, branch coordinates, theme persistence, responsive navigation and visual regressions. Unit and component tests exercise shared logic and controls. No live ASP.NET Core or payment provider was supplied for integration testing.
