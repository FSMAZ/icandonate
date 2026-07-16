# Database & API Performance Audit

**Stack:** Next.js 14 App Router · Prisma · Supabase PostgreSQL · NextAuth · Tailwind  
**Goal:** Faster page loads without changing product behavior, auth flow, UI, or leaving Supabase.  
**Date:** 2026-07-16

---

## Verdict

The biggest wins were **stopping expire-on-every-request write storms**, **slimming dashboard/listings queries** (`select` + `_count` instead of full relation dumps), **adding composite indexes**, and **reducing client polling**. Prisma was already a correct singleton.

---

## Implemented (safe) optimizations

| Area | Change |
|------|--------|
| Expire sweeps | Throttled global (5 min) + per-user dashboard (2 min) via `src/lib/listing-expiry.ts` |
| Listings GET | Cursor pagination, `select`, session+expire in `Promise.all` |
| Dashboard GET | `_count.views`, one distinct contact query, skip unused people join |
| Messages | Cap + dual indexed lookups; thread `select` + limits |
| Schema | Composite indexes on Listing / Message / ListingView / User / SchoolRequest |
| Prisma | Dev `query` logging; singleton unchanged |
| Auth | Lean `select` on login / Google sign-in |
| Client | Longer poll intervals; dashboard `/me` overlap; portal `limit=24`; listings cursor pages |

**Apply indexes in production:** `npx prisma migrate deploy` (migration `20260716180000_performance_indexes`). Vercel build should run migrate if your build script already does; otherwise run once against Supabase.

---

## Ranked recommendations

### High impact

#### 1. Throttle listing expiry (implemented)
- **Why slow:** Every listings/dashboard hit ran `updateMany` on active listings → write amplification + lock contention on Supabase.
- **Estimated improvement:** 40–70% fewer writes on hot paths; feed latency often −100–400ms under load.
- **Files:** `src/lib/listing-expiry.ts`, `src/app/api/listings/route.ts`, `src/app/api/dashboard/route.ts`

#### 2. Composite indexes for feed / dashboard / filters (implemented)
- **Why slow:** Filters on `status`, `school`, `grade`, `city`, `userId`, `createdAt`, `expiresAt` without indexes → sequential scans.
- **Estimated improvement:** 2–10× faster filtered listing queries as data grows.
- **Files:** `prisma/schema.prisma`, `prisma/migrations/20260716180000_performance_indexes/migration.sql`

#### 3. Dashboard: stop loading all views + messages (implemented)
- **Why slow:** `include: { views, messages }` pulled full rows per listing (classic over-fetch / N+1 shape).
- **Estimated improvement:** 60–90% less dashboard payload/DB time for active sellers.
- **Files:** `src/app/api/dashboard/route.ts`

#### 4. Listings feed pagination + `select` (implemented)
- **Why slow:** Unbounded `findMany` + heavy includes; no cursor.
- **Estimated improvement:** Stable p95 as inventory grows; first page often −30–50% vs full table.
- **Files:** `src/app/api/listings/route.ts`, `src/app/(app)/listings/page.tsx`, `src/components/landing/ListingsPortal.tsx`

#### 5. Reduce notification / dashboard / messages polling (implemented)
- **Why slow:** Bell every 5s, dashboard every 8s, messages every 2s → duplicate API + DB load from every open tab.
- **Estimated improvement:** ~6× fewer notification queries; ~2.5× fewer dashboard polls; ~2.5× fewer message polls.
- **Files:** `src/components/NotificationBell.tsx`, `src/app/(app)/dashboard/page.tsx`, `src/app/(app)/messages/page.tsx`

---

### Medium impact

#### 6. Messages inbox: cap + indexed dual query (implemented)
- **Why slow:** Unbounded OR on `senderId`/`receiverId` scans large message tables poorly.
- **Estimated improvement:** 40–70% faster inbox as chats grow.
- **Files:** `src/app/api/messages/route.ts`, `src/app/api/messages/[threadId]/route.ts`

#### 7. Prisma `select` everywhere hot paths (implemented / verified)
- **Why slow:** Default `include`/`findUnique` returns unused columns and nested graphs.
- **Estimated improvement:** 10–30% less I/O per request.
- **Files:** listings, dashboard, messages, view, auth, me, settings, verify-status

#### 8. NextAuth JWT strategy (already good) + lean selects (implemented)
- **Why slow:** Full user rows on authorize / Google sign-in.
- **Estimated improvement:** Small but consistent login latency win; session requests stay JWT-only (no DB per page).
- **Files:** `src/lib/auth.ts`

#### 9. Parallel independent fetches (implemented where safe)
- **Why slow:** Sequential await of independent queries/API calls.
- **Estimated improvement:** −50–150ms on listings GET and dashboard client load.
- **Files:** listings API, messages POST/thread, dashboard page (`/dashboard` + `/me`)

#### 10. Server Components + `unstable_cache` / `revalidate` (recommended, not fully applied)
- **Why slow:** Client `"use client"` pages refetch on mount; public feed is dynamic every time.
- **Estimated improvement:** Landing portal could cache 30–60s public listings (−1 DB round-trip per visitor).
- **Files to modify later:** consider RSC wrapper for `ListingsPortal` data; `unstable_cache` around a public listings loader with `revalidate: 60`. **Do not cache** dashboard, messages, notifications, or session-specific contacted flags without careful keying.

---

### Low impact

#### 11. Prisma singleton (already correct)
- **Why it mattered:** Without `globalThis`, serverless spins up many clients → connection exhaustion on Supabase.
- **Files:** `src/lib/prisma.ts` (kept; added dev query logs)

#### 12. Dev Prisma query logging (implemented)
- **Why useful:** Surfaces N+1 and slow SQL during local work.
- **Files:** `src/lib/prisma.ts`

#### 13. Cursor pagination for listings (implemented server-side; client accumulates pages)
- **Why:** Offset pagination gets slower on deep pages; cursor stays O(1) with `(createdAt, id)` order.
- **Files:** `src/app/api/listings/route.ts`, listings page

#### 14. React re-renders / duplicate requests
- **Findings:** No major StrictMode-only double-fetch bugs beyond intentional polling. Dashboard previously chained `/me` after `/dashboard` (fixed with overlapping fetch). Polling was the main duplicate-request source (mitigated).

#### 15. Unused “people” dashboard join (skipped)
- **Why:** Heavy join while UI hides people → wasted work (now gated `INCLUDE_PEOPLE = false`).

---

## Index recommendations (applied)

| Model | Index | Purpose |
|-------|--------|---------|
| Listing | `(status, createdAt)` | Active feed sort |
| Listing | `(status, school, grade)` | School/grade filters |
| Listing | `(userId, status, createdAt)` | Dashboard / mine |
| Listing | `(status, expiresAt)` | Expiry sweeps |
| Listing | `(city, status, createdAt)` | City-scoped feed |
| Message | `(receiverId, read)` | Notification unread count |
| Message | `(listingId, senderId, receiverId)` | Thread lookups |
| ListingView | `(listingId, viewedAt)`, `(viewerUserId, viewedAt)` | Views / contacted |

---

## What was intentionally not changed

- Business rules, auth providers/flow, UI design, Supabase as provider
- Real-time messaging architecture (still poll-based; websockets later if needed)
- Full migration of listings UI to Server Components (recommended separately)

---

## Follow-ups (2026-07-16)

- **SchoolRequest RLS** enabled + `anon`/`authenticated` revoked (`20260716190000_school_request_rls`) — clears Supabase “Data API accessible” warning; Prisma still works.
- **Dashboard** server-renders data (no “Loading dashboard…” wait on first paint); dropped `/api/me` + polling.
- **Landing** portal listings via `unstable_cache` (60s); bookshelf dynamically loaded.
- **SessionProvider** `refetchInterval={0}` / `refetchOnWindowFocus={false}` to cut auth chatter.

## How to verify

1. `npx prisma migrate deploy`
2. `npm run build`
3. Dev: watch Prisma `query` logs while opening `/listings`, `/dashboard`, `/messages`
4. Confirm feed still returns all listings (client walks `nextCursor`), dashboard views/contacts still populate
5. Supabase → Table Editor → SchoolRequest → RLS should show enabled
