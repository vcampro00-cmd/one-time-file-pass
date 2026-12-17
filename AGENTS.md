<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Edit reseller client names only on reseller_links.label via a session-verified, reseller-scoped update; certification and warranty dates stay untouched.
- Keep Apple PRODUCT display mapping in device-identification.ts, separate from access-model rules; unknown identifiers remain visible and missing hardware data is never invented.
- Resolve Profile Service VERSION builds through the verified ios-build-versions table for display only; keep stored values intact and label unknown builds explicitly instead of guessing.
- Open KravaSign synchronously in the UDID copy click handler before awaiting clipboard completion; this preserves browser popup activation without sending the UDID in the URL.
- Keep admin sections in shared navigation and device details collapsed per row, with one source selector; this avoids repeated controls overwhelming the device list.
- Bind purchased-code certification to its code ID and universal-code certification to its selected model using distinct expiring HMAC tokens; persist the universal selection on the device, prefer the purchased model, and require an installation signal plus an active device for compatible short-lived follow-up downloads.
- Reseller-panel warranty dates derive from reseller_links.used_at (successful profile certification), never from link creation or IPA publication, using the shared warranty helper to avoid starting coverage before certification.
- License billing lives in its own routes, tables and operator role; never share download passwords or upload administration, because license validity is independent of file access.
- Fulfill license payments atomically through the service-only SQL function after verifying the Stripe session and line-item lookup key; manual renewals extend the same license, so webhook retries cannot duplicate validity.
- Download passwords are stored only as SHA-256 hashes and redeemed in a public server fn using the admin client; a code is reusable until expires_at (first use recorded in used_at) so a visitor session lasts the full window.
- Shared password rules (TTL, format, status) live in src/lib/codes.ts and are covered by src/lib/codes.test.ts.
- Files live in the private `files` bucket under `<owner_id>/...`; visitors only get short-lived signed URLs.
- Use the shared BrandLogo component for site branding so all screens reference the same uploaded asset; derive the favicon from that asset's symbol.
- Printed warranty branding uses the shared logo asset and a global print-accent token, keeping certificates consistent with the website while preserving paper contrast.
- Keep website presentation in shared semantic tokens and technical-surface utilities in src/styles.css; page-level styling must not change business behavior, so all existing flows retain their implementation.
- Keep server-function chains on the builder methods the installed `@tanstack/start-client-core` actually exports (check `node_modules` before writing a chain): the current build exposes `.validator()`, not `.inputValidator()`, and a renamed method typechecks but crashes the whole page at render.

- Derive sitemap URLs from required route staticData.sitemap decisions through the versioned sitemap helper; exclude owner, auth and purchase flows so future routes cannot leak into search by default.
- Keep one shared router-core version across Router and Start so server-route type augmentations reach the same module.
- Serve the DNS profile only through the public download handler with a 10-minute HMAC token issued by successful code redemption; never place the profile in public assets, so a hidden button is not the only access control.
- Keep reconstructed native companion-app source and license-policy tests under native/vcampro with SDKs and packaging output under /tmp; its HTTPS live-license checks gate companion controls only, because the original dependent camera tweak must remain unchanged.
- Device certification (UDID capture via Profile Service, owner-uploaded signed IPA, itms-services manifest) lives in /appareil + /api/public/udid/*; device pages are reachable only by their random token so no customer login is needed.
- Derive device categories and installation eligibility through shared device-status rules; cancelled_at preserves device history while blocking new manifests and client installation until reactivation.
- Persist optional customer steps in public.customer_steps, with public reads and writes restricted to the separate download_operators allowlist; missing settings default off so certification remains the only default step and license operators gain no download administration rights.
- Reseller panels live at /revendeur behind owner-created username + PBKDF2 password with hashed 30-day session tokens (no auth accounts, signup stays closed); new certificates use a separate reseller model/price catalog and verified Stripe fulfillment with one link per paid session/environment; legacy balances stay for owner settlement, so direct-customer prices and old records remain intact.

- Claim reseller certification links and persist the device atomically through certify_reseller_device, checking Apple PRODUCT against the purchased model; this prevents mismatched phones, reused links and lost links on failed device saves.
- getResellerPanel pairs devices with links by timestamp (reseller-devices.ts); never returns UDID, serial or device token.
- Reseller certificate checkout requires a client name via certificateClientName (UI and server validator); short link length is SHORT_CODE_LENGTH in resellers.ts and isShortCode keeps accepting older longer codes so issued links stay valid.
- notifyNewDevice emails the owner's fixed inbox, falls back to notifyOwner, never blocks certification.
- Stripe prices are tax-inclusive: set tax_behavior inclusive in sandbox and live (default adds VAT on top); reseller checkout refuses others.
- Reissue reseller QRs only via reissue_reseller_link, unused links only: one payment never yields two usable links.
- Reseller prices: reseller_prices (owner-only, cents, no row = default); checkout charges and records that amount, fulfillment verifies it, so price edits never touch paid purchases.
