# TODO - Verlanglijstje v3

This list reflects the current repository, not the original implementation plan. Items below are open unless explicitly marked otherwise. Production behavior cannot be confirmed from this checkout.

## Open Work

### Account deletion
- [ ] Add an authenticated account-deletion flow with a clear confirmation.
- [ ] Define and implement deletion/anonymization for the account's lists, items, follows, and reservation/donation data.
- [ ] Decide whether deletion is immediate or has a grace period; send confirmation if required.

### Owner edits or deletes a reserved/donated item
- [ ] `updateItem` performs no status check: the owner can rename an item and change its URL, price and description while it is reserved or donated. The gift record stays attached to the changed row and the giver is never informed. The owner cannot see the problem either, since their own view redacts gifts.
- [ ] `deleteItem` hard-deletes the row (`DELETE FROM items`), destroying `givenby`, `givenat` and `givencomment` with it. On MyISAM, with no foreign keys and no audit trail, this is unrecoverable, and the giver gets no notice - even if they already bought the present.
- [ ] Decide whether owner deletion should become a soft delete. v2 appears to have used `status = 'X'`: production held 228 such rows on 2026-12-05. v3 never writes that status and never filters it, so those items are still returned and rendered, and they inflate `itemCount` (`listController.ts:35` and `:45`).
- [ ] `redactGift` rewrites every non-revealed status to `'A'`, `'X'` included, so a v2-hidden item reappears as a normal available item in the owner's view. It should only rewrite `'R'` and `'S'`.
- [ ] Consider notifying the giver by email when an item they reserved or donated is edited or deleted. That is the only way to close the loop without revealing the gift to the owner; it needs a new template, as only share and password-reset mails exist.
- [ ] Keep the owner's delete confirmation text identical for every item: a status-aware warning would itself reveal that someone already bought the present.

### Pending database migration
- [ ] Run `db-migrations/007-showfrom-reveal-date-only.sql` against production. Migrations are **not** applied automatically on startup - nothing in the app reads `db-migrations/`, so each file is applied by hand. 007 clears 591 leftover owner-set `showfrom` dates on items that are not donated; all of those dates are in the past, so it changes nothing visible and is cleanup only. The affected rows are backed up in the `items_showfrom_backup_007` table on the server; drop it once 007 has run.

### Automated tests
- [ ] Replace the `npm test` placeholder with a runnable test suite.
- [ ] Cover authentication and password reset, list/item permissions and operations, search, and public sharing.
- [ ] Test share-ID encoding/decoding against known IDs from the Java application.

### Production verification
- [ ] Confirm the live deployment version and verify HTTPS/Nginx proxying to the app on port 3007.
- [ ] Confirm production configuration and credentials are securely provisioned; rotate credentials if they have been exposed.
- [ ] Verify database backup and restore, and ensure error logging and uptime monitoring are in place.

### Documentation refresh
- [ ] Update `README.md`, `QUICKSTART.md`, and `PROJECT_SUMMARY.md`; they still describe setup and implementation as future work and include stale project/config details.
- [ ] Review `API.md` for consistency with the current routes. API documentation already exists; do not recreate it.
- [ ] Add or link a concise user guide and production backup/deployment instructions if these are still needed.

## Verified Implemented

Repository inspection confirms the main auth/profile/password-reset flow, list and item management, follows, search, public sharing, responsive UI, translations, database configuration/migrations, email utilities, security headers, and rate limiting are present. This is a code-presence check, not a fresh end-to-end production test.

## Deferred Ideas

Not committed release work: PWA/offline support, push notifications, item images, rich-text descriptions, import/export, list templates, activity feed, email digests, social sharing, dark mode, accessibility improvements, admin tools, and analytics.

## Deployment History

The old checklist records production deployments through v3.0.2 on 2026-07-01. v3.0.17 was deployed to production on 2026-12-05 via `updVerlang.sh`; `/api/health` and pm2 both report 3.0.17.
