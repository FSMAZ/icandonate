# Adding a new assistance type

icandonate is a **Verified Assistance Platform**. Books, Education fees, and Medical are modules of the same platform — not separate products.

Every module uses the same engines:

| Engine | Location |
|--------|----------|
| Authentication | `next-auth` + shared session helpers |
| Verification | `src/modules/verification-engine` + `verification-service` |
| Campaign | `src/modules/campaign` + `campaign-create-service` |
| Donation | `src/modules/donation-engine` |
| Payment | `src/modules/payment` |
| Notifications | `src/modules/notification` |
| Messaging | existing messaging module |
| Admin | `src/modules/admin` + `/admin/*` |

**Rule:** engines must never branch on `CampaignType`. All type-specific behaviour lives in an `AssistanceTypeDefinition` plugin.

## Checklist (new CampaignType)

1. **Prisma enum** — add value to `CampaignType` in `prisma/schema.prisma` + migration.

2. **Seed category** — `CampaignCategory` row (`slug`, `name`, `type`).

3. **Plugin** — `src/modules/<name>-assistance/plugin.ts` implementing `AssistanceTypeDefinition`:
   - `createSchema` (Zod) — type-specific fields only
   - `toCreateInput` — map parsed body → shared `CreateCampaignInput` (`details` JSON for custom fields)
   - `requiredDocKinds` / `docKindAliases`
   - `presentation` — public copy (story heading, payee, beneficiary, CTAs)
   - `buildFaq`
   - `runRiskChecks`, checklist serialize/parse/complete (+ `checklistBodySchema`)
   - `markDisbursementSent` / `attachDisbursementReceipt` when payout applies
   - `usesCampaignEngine: true`

4. **Register** — one line in [`src/modules/shared/registry.ts`](src/modules/shared/registry.ts).

5. **Thin UI routes** (optional wrappers):
   - `/assist/<slug>` browse (`CampaignList` with `newHref` / `browseCta` from `getPlugin`)
   - `/assist/<slug>/new` create form posting `{ type: "YOUR_ENUM", … }` to `/api/assist/cases`

6. **Do not edit** for type-specific logic:
   - `src/modules/verification/` / `verification-engine/`
   - `src/modules/campaign/`
   - `src/modules/donation-engine/`
   - `src/modules/payment/`
   - `src/modules/notification/`
   - `src/app/api/assist/cases/route.ts` (already plugin-driven)
   - admin verification / disbursement API routes (already plugin-driven)

## Contract reference

See [`src/modules/shared/domain/plugin.ts`](src/modules/shared/domain/plugin.ts) (`AssistanceTypeDefinition`).

Examples:

- Education: [`src/modules/fee-assistance/plugin.ts`](src/modules/fee-assistance/plugin.ts)
- Medical: [`src/modules/medical-assistance/plugin.ts`](src/modules/medical-assistance/plugin.ts)
- Books (legacy listings): [`src/modules/books/adapter.ts`](src/modules/books/adapter.ts) — `usesCampaignEngine: false`

## Books exception

`CampaignType.BOOK` keeps legacy `Listing` + `/books` + `/listings`. Do not migrate Listing into Campaign unless product requires it.

## Architecture invariant

```
New assistance type = enum + category seed + plugin + register
                     + thin UI pages
                     ≠ new engines or type switches in shared code
```
