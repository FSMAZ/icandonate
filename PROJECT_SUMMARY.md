# icandonate — Project Summary (End to End)

**Product:** Verified local used-book sharing for Karachi  
**Tagline:** Sharing is Caring. Verified. Trusted. Local.  
**Hero:** Give books a second life.  
**Live:** https://icandonate.com · https://www.icandonate.com  
**Repo:** https://github.com/LoopVerses/icandonate  

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma + Supabase Postgres · next-auth (Credentials + Google) · Zod + React Hook Form · Resend (optional email) · Google Analytics (`G-VTHPNT52J4`) · deploy on Vercel  

**No AI/LLM** in this product (by design).

---

## 1. What the product does

Users in **Karachi** list books they want to **buy** or **sell/donate**, scoped to a real institution (school, college, university, institute, or Other/Home). Others browse with the same filters, open a listing, reveal contact (per owner settings), message the owner, or share a public link.

Core promise: **local + verified institutions** so matching stays campus-relevant, not a generic city marketplace.

---

## 2. Brand & design

| Token | Hex | Role |
|-------|-----|------|
| Wall | `#654321` | Brand, primary CTA |
| Brown | `#6B492B` | Secondary / hover |
| Moss | `#6E5E2C` | Accents / success CTAs |
| Sand | `#F3EBE0` | Page atmosphere |
| Surface | `#FFF9F1` | Cards / panels |
| Danger | `#A33B2B` | Errors + handover tip |

**Fonts (Google via `next/font`):**
- Body / UI: **Hanken Grotesk** (`--font-sans`)
- Headings: **Bricolage Grotesque** (`--font-display`)

**Assets:**
- Logo: `public/images/Logo_icandonate_main.png` (+ light `logo_light.png` on dark panels)
- Favicon: white logo `public/images/logo_light.png`
- No `.com` suffix on logo / headlines

**UI language:** Product copy is **English** (even when ops chat is Urdu/Roman).

---

## 3. User journeys (end to end)

### A. Sign up → verified account

1. `/signup` — name, email, Pakistan phone, password (`?next=` preserved for deep links).  
2. Email verification token (Resend if `RESEND_API_KEY` set).  
3. Credentials login blocked until verified; Google users are auto-verified.  
4. After auth, redirect to `?next=` or app home.

### B. Create a book listing (`/books`)

Multi-step form:

1. **Buy / Sell**  
2. **Place** — institution cascade (see §5)  
3. **Books** — subjects, detail, condition (sell), price  
4. **Meetup** — school / pickup / deliver + notes  
5. **Contact** — phone prefilled from profile  

Listing is stored with `city = Karachi`, optional `schoolId` → `School`, and `grade` when type is School.

### C. Browse & match (`/listings`)

1. Same cascade filters: Town → Area → Type → (College: Gov/Private) → Institution → Class (schools).  
2. Optional price filter.  
3. Card actions: **View** (detail modal), **Share** (`/share/<id>`), **Contact** / Message.  
4. Owner contact reveal respects `contactPriority` (message only / show email / show phone).

### D. Share link (guest → member)

1. Guest opens `https://icandonate.com/share/<id>`.  
2. Signup/login gate with `?next=` back to listings View.  
3. Returns to `/listings?view=<id>` with the listing open.

### E. Messages

Listing-scoped threads (`/messages`): sender/receiver, read flags, poll-based refresh (no websockets yet).

### F. Volunteer

Public `/volunteer` form (area via dropdown) → `VolunteerInterest` → admin `/admin/volunteers`.

### G. Admin

- `/admin/schools` — approve/reject user-submitted institutions  
- `/admin/volunteers` — triage volunteer leads  

---

## 4. Public site (marketing)

| Route | Purpose |
|-------|---------|
| `/` | Landing: hero → listings portal → FAQ → CTA |
| `/login` · `/signup` | Auth; honor `?next=` |
| `/share/[id]` | Public share entry + OG image |
| `/volunteer` | Volunteer interest form |
| `/request-school` | Legacy school-add request |
| `/future-plans` | Interactive roadmap |
| `/support-us` | Support + bank transfer |
| `/feedback` | Feedback → `icandonatecom@gmail.com` |

---

## 5. Institution cascade (core feature)

**Component:** `src/components/InstitutionCascade.tsx`  
**Used on:** `/books` (form) and `/listings` (filters)

### Flow

```
City = Karachi (fixed, read-only)
    → Town / zone (Korangi, Gulshan, Orangi, …)   ← "Karachi" is NOT a town
        → Area (locality inside that town)
            → Type: School | College | University | Institute | Other/Home
                → [College only] Ownership: Government | Private
                    → Institution dropdown
                        → [School only] Class / grade
                        → Readonly code when present (BSEK / GCOL / PCOL / HEC)
```

### Behaviour by type

| Type | Area required? | Extra filter | Institution source |
|------|----------------|--------------|--------------------|
| **School** | Yes | — | BSEK-coded schools in that area (deduped) |
| **College** | Yes | **Government / Private** | Affiliated college lists (gov + private) |
| **University** | Optional for list | — | **City-wide** HEC Karachi list |
| **Institute** | Yes | — | Seeded / user-submitted |
| **Other / Home** | — | — | No institution / grade |

### Deduping (schools)

`src/lib/school-dedupe.ts` collapses Boys/Girls dual codes and fuzzy near-duplicates (typos, word order, locality suffix) so the dropdown stays clean. Brand branches (e.g. Beaconhouse per area) stay separate.

### User-submitted institutions

If missing: “Can’t find yours? Add it” → `POST /api/schools` as `PENDING` → admin approve. Colleges can carry `ownership`. Daily cap on pending submissions.

---

## 6. Institution data (seeded registries)

Approximate **seed file** sizes (source of truth under `prisma/data/`):

| Dataset | File | Count | Codes | Notes |
|---------|------|------:|-------|-------|
| Areas | `karachi-areas.json` | ~900+ | — | `name` + `district` + `town`; town ≠ city |
| Schools (BSEK) | `bsek-schools.json` | ~6,700+ | BSEK / board codes | Built from Excel via Python |
| Gov colleges | `gov-colleges.json` | **181** | `GCOL-###` | Area-mapped, ownership `GOVERNMENT` |
| Private colleges | `private-colleges.json` | **173** | `PCOL-###` | Area-mapped, ownership `PRIVATE` (1 duplicate skipped) |
| Universities (Karachi) | `hec-universities.json` | **59** | `HEC-###` | From HEC recognised list, `City=Karachi` |
| HEC full (reference) | `hec-universities-all.json` | **279** | — | National list; not all seeded (app is Karachi-only) |
| Brand branches | `karachi-institutions.json` | ~110 branches | — | Legacy/brand campuses |

**Live DB** (after migrate + seed) is on the order of **~10k+** approved institutions across types (schools dominate). Exact counts change with remaps/dedupes.

### Build / seed commands

```bash
# Rebuild JSON from raw sources
npm run db:build-schools        # BSEK Excel → bsek-schools.json
npm run db:build-colleges       # gov + private raw → JSON
npm run db:build-universities   # HEC HTML scrape → hec-universities.json

# Apply schema + seed
npx prisma migrate deploy
npm run db:seed

# Colleges + universities only (skip full BSEK re-seed)
# PowerShell:
$env:SEED_COLLEGES_ONLY='1'; npx tsx prisma/seed.ts
```

### Python builders

| Script | Input → Output |
|--------|----------------|
| `scripts/build-all-schools.py` | Excel → `bsek-schools.json` |
| `scripts/build-gov-colleges.py` | `gov-colleges-raw.txt` → `gov-colleges.json` |
| `scripts/build-private-colleges.py` | `private-colleges-raw.txt` → `private-colleges.json` |
| `scripts/build-hec-universities.py` | HEC page HTML (`hec-recognised.html`) → `hec-universities.json` |
| `scripts/dedupe-campus-schools.ts` | DB cleanup for campus duplicates |

**HEC source:** https://www.hec.gov.pk/english/universities/Pages/recognised.aspx  
Parser reads SharePoint cards (`City='Karachi'`, Province, Sector, Discipline).

---

## 7. Data model (Prisma → Supabase)

| Model | Role |
|-------|------|
| **User** | Auth, `isAdmin`, soft delete (`deletedAt`), contact priority, primary area |
| **Area** | Karachi localities: `name`, `district`, `town`, `isActive` |
| **School** | Any institution branch: `type`, `ownership?`, `externalCode?`, `address`, `areaId`, PENDING/APPROVED/REJECTED |
| **Listing** | Buy/sell post; `city` default Karachi; `schoolId` → School; `grade` for schools |
| **ListingView** | Unique viewer per listing |
| **Message** | Listing-scoped chat |
| **SchoolRequest** | Legacy add-school form |
| **VolunteerInterest** | Volunteer applications |

**School.ownership:** `GOVERNMENT` \| `PRIVATE` (colleges; universities may mirror HEC sector).  

**RLS:** Area + School locked for anon/authenticated in Supabase; app uses Prisma `DATABASE_URL` / `DIRECT_URL`.

---

## 8. API map

| Endpoint | Role |
|----------|------|
| `/api/areas` | Towns + areas; `withSchools`; filters `town`, `type`, `ownership`; **excludes town “Karachi”** |
| `/api/schools` | GET approved institutions (`type`, `areaId`, `ownership`, `q`) · POST pending submit |
| `/api/listings` | Feed filters + create; `institutionType`, `ownership`, `schoolId`, `grade`, `price` |
| `/api/listings/[id]` | GET single · PATCH/DELETE owner |
| `/api/listings/[id]/view` | Record view |
| `/api/messages` · `/api/messages/[threadId]` | Threads / chat |
| `/api/me` · `/api/settings` | Profile |
| `/api/volunteer` | Volunteer submit |
| `/api/admin/schools` · `[id]` | Admin institution queue |
| `/api/admin/volunteers` · `[id]` | Admin volunteers |
| `/api/signup` · `/api/auth/*` | Auth + verify |
| `/api/feedback` | Feedback email |

---

## 9. App routes (after login)

**Nav:** Dashboard · Listings · Messages · Support · Feedback · Future Plans  

| Route | Purpose |
|-------|---------|
| `/dashboard` | Stats + your listings (English empty states) |
| `/listings` | Feed + cascade filters + View / Share |
| `/books` | Create listing wizard |
| `/messages` | Inbox / thread |
| `/settings` | Profile + contact priority |
| `/admin/schools` | Approve institutions |
| `/admin/volunteers` | Volunteer triage |

---

## 10. Auth (detail)

1. **Signup** — name, email, Pakistan phone, password  
2. **Email verify** — token link  
3. **Login blocked** until verified (Credentials); Google auto-verified  
4. **`?next=`** preserved through signup/login/Google for share deep links  

---

## 11. Run locally

```bash
npm install
npx prisma migrate deploy
npx prisma generate
npm run db:seed          # full seed (areas + BSEK + colleges + universities + brands)
npm run dev
```

**Env (`.env`):** `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, Google OAuth (optional), `RESEND_API_KEY` (optional).

**Heavy seed tip:** Prefer `DIRECT_URL` / low concurrency against Supabase pooler.

---

## 12. Deploy

- **Vercel** build: `node scripts/build-with-prisma.js` (`prisma generate` + `next build`)  
- Migrations: `prisma migrate deploy` against production DB  
- `scripts/` excluded from app `tsconfig` so seed helpers do not break Vercel typecheck  

---

## 13. Still open / next

1. Final Instagram URL on marketing  
2. Verify domain on Resend for production email  
3. Soft-delete policy polish  
4. Message polling → websockets if volume needs it  
5. Institutes registry (structured list beyond brand seed)  
6. Optional: more HEC campuses / private college updates as lists change  

---

## 14. Changelog snapshot (institutions work)

| When | What |
|------|------|
| Jul 2026 | Karachi areas + BSEK schools cascade; dedupe; English UI |
| Jul 2026 | College ownership field; 181 gov + 173 private colleges; Gov/Private UI step |
| Jul 2026 | Town list excludes city name “Karachi” |
| Jul 2026 | HEC scrape → 59 Karachi universities; city-wide university dropdown |

---

*Updated 26 Jul 2026 — End-to-end: auth → cascade (town/area/type/ownership) → schools · colleges · HEC universities → listings · share · messages · volunteer · admin.*
