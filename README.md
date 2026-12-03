# BuildHaul — Construction Marketplace & Logistics (frontend)

Next.js frontend for a Nepal construction materials + machinery marketplace with a
logistics-intelligence core: road-aware delivery routing, vehicle suitability, and
versioned delivery-cost estimates. Public site + buyer flow are built end-to-end;
the other roles (supplier, transport, dispatcher, admin, driver) are navigable shells.

Frontend only. It runs against a **typed mock API** today and swaps to the real
Express `/api/v1` by flipping one env flag — no code changes.

## Run

```bash
npm install
cp .env.example .env.local   # mock mode by default
npm run dev                  # http://localhost:3000
```

```bash
npm run build && npm start   # production build
npm run lint                 # eslint (clean)
```

## Data source (the one seam)

`NEXT_PUBLIC_API_MODE` selects the adapter in `src/lib/api/client.ts`:

- `mock` (default) — `src/lib/api/adapters/mock.adapter.ts`: in-memory Kathmandu-valley
  fixtures (`src/mocks/`) plus the real logistics engines (suitability, pricing, cargo,
  route geometry). No backend needed.
- `rest` — `src/lib/api/adapters/rest.adapter.ts`: hits `NEXT_PUBLIC_API_BASE_URL`
  (`/api/v1`). Wire the backend, set the flag, done.

Both implement the same `Api` interface (`src/lib/api/types.ts`), so every screen,
hook, and component is agnostic to which one is live.

## Map

Delivery planning uses a real MapLibre GL map (`src/components/maps/`) with demo OSM
raster tiles, icon markers, hazard icons and a legend under the map. The demo road
segments (`src/mocks/road-geometry.json`) were snapped to OpenStreetMap roads once with
the public OSRM demo router. In mock mode, delivery routes are fetched live from that
router and fall back to an approximate line when it is unreachable. Production needs a
tile provider with a usage agreement/key and a real routing service (Valhalla) — see
`project.txt`.

## Images

Photos in `public/images/` are free-licence photos from Unsplash (Unsplash License, no
attribution required). They stand in for real supplier photography; product images come
from the `image` field, so real uploads replace them with no code change.

The app is light-theme only for now (`forcedTheme="light"` in `src/providers/index.tsx`);
the dark tokens remain in `globals.css` for later.

## Honest-by-design rules (from the spec)

- `unknown` is never shown as safe/pass — an unverified limit lands on "manual review",
  not a green tick.
- Volume is never converted to weight without a known density.
- Estimates are labelled as estimates, with a rate-version + data-freshness snapshot —
  never shown as a confirmed price.
- No fake live GPS; tracking demo is clearly labelled.
- The home page reviews (`REVIEWS` in `src/components/home/client-reviews.tsx`) are
  placeholder copy, with Unsplash photos where nobody can be identified. Replace them with
  real buyer reviews and photos, used with permission, before launch.

## Auth

Dev **mock** auth only (`src/lib/auth/`) — a role switcher persisted to localStorage,
for walking the dashboards. Real cookie/JWT session wires up with the backend.

## Stack

Next.js (App Router) · React 19 · TypeScript · Tailwind v4 (CSS-first tokens) ·
shadcn/ui (radix) · TanStack Query · react-hook-form + zod · MapLibre GL · next-themes ·
lucide-react.

## Layout

```
src/app/        route groups: (public) (auth) + buyer/ supplier/ transport/ dispatcher/ admin/ driver/
src/components/  ui/ (shadcn) layout/ maps/ logistics/ marketplace/ common/
src/features/    delivery-estimate/ products/  (feature slices)
src/lib/         api/ auth/ logistics/ formatting/
src/mocks/       fixtures + geo (GeoJSON)
src/types/       domain types
```
