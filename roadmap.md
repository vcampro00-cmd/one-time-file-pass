# Roadmap

- [ ] Automatic WhatsApp thank-you for cash payments only (owner correction): WhatsApp Business linked and French template submitted to Meta. Identify where cash payments are recorded before implementing; do not attach automatic sends to Stripe checkouts. Sending, durable inbox, delivery tracking and end-to-end checks are not yet implemented.

- [x] Allow resellers to edit their own client names in link history and certified devices; 24 tests passed (required names, reseller-scoped writes, unchanged certification dates). Save from both tabs, cancel, reload persistence and mobile layout verified with fictitious records, then removed. No publishing performed.

- [ ] New-device notice to vcampro00@gmail.com from vcamproinstaller.com: template and sending wired; waits on the email domain finishing DNS verification (test send refused with domain_not_verified and fell back to the project owner's Lovable address). Re-test a real delivery once verified.

- [x] Email the project owner when a new phone finishes the certification profile (site and reseller links), with model, iOS, origin, client name and UDID. One test notice confirmed as sent in the delivery log; fictitious test device removed. Reseller-link notice path not exercised end to end; no publishing performed.

- [x] Reseller certificates: client name mandatory before payment (button and server), certification codes shortened to 4 characters and shown without https://; older 6-character links still open. 28 tests passed; blocked/enabled payment verified in the panel. No new paid link generated in this check; no publishing performed.

- [x] Split the reseller panel into three tabs: certification, certified devices (model, identifier, iOS version, client name, warranty end) and account (password change). Tabs, device list of a real reseller and mobile width verified with the owner session; 21 tests passed. Password change itself not exercised; no publishing performed.

- [x] Replace reseller credits with per-device certificates: iPhone 7 at 50 €; iPhone 8, SE 2020, X, XS, XR and 11 at 100 € each. Confirmed payment required before link/QR; legacy balances preserved for direct owner settlement. Twenty-seven tests passed; desktop/mobile model selection, real sandbox iPhone 11 payment, identical paid-return recovery, model-mismatch rejection, one-time certification and private customer confirmation verified. Test payment/link/device removed. Physical iPhone installation and production payment not tested; publish required.

- [x] Fix iPhone 11 on iOS 18.5 opening the certification profile as text in Safari: all certification flows now use a real .mobileconfig URL with the exact Apple MIME type, and legacy profile URLs redirect to it. Seventeen tests passed; new URL, redirect and direct certification page verified over HTTP. Physical-iPhone installation and publishing remain unverified.

- [x] Add separate iPhone SE 2020 and iPhone 11 choices at 150 € each; certification only, with the owner uploading each signed IPA manually from the device row. Twenty tests passed; two complete test-card purchases, model-bound code redemption, zero automatic files, signed profiles HTTP 200, reload and desktop/mobile presentation verified. Test rows removed; no physical-iPhone installation or publishing performed.

- [x] Renew website presentation and shared logo/favicon in black and fluorescent green, including print-certificate branding; desktop/mobile model selection, code entry, login, licences, reseller login and all authenticated owner sections checked with no overflow/runtime errors; 18 regression tests passed. No publishing or IPA modifications performed.

- [x] Add iPhone 8/7 selection before code entry, matching payment, and HMAC-bound universal-code model persisted through certification and compatible post-install downloads; 34 tests passed, both choices/reload verified desktop/mobile, actual universal redemption → callback → manifest → virtual camera signed download 200 with warranty below verified; test device removed. No publishing or physical-iPhone installation performed.

- [x] Send iPhone 8 buyers from signed-IPA installation to compatible apps, with warranty below; 31 tests passed, real code redemption → certification callback → installation manifest → client page → signed download verified on desktop/mobile, cancellation blocked and test rows removed. No publishing or physical-iPhone test; the website detects installation start, not completion.

- [x] Show reseller-device warranty end dates, five months from successful profile certification (used_at), in reseller history; expired dates turn red with EXPIRÉE. Eleven tests passed and actual signed-in reseller date verified on desktop/mobile (08/11/2026 → 08/04/2027). Existing credit-purchase button mobile overflow is outside this request; no publishing performed.

- [x] Organize administrator workspace into devices, code generator and customer settings; certified/pending/cancelled filters, cancellation/reactivation persistence, blocked cancelled manifest/client view and actual code generation verified with owner session. Eleven tests passed; desktop/mobile checked without runtime errors. No publishing performed.

- [x] Default customer view to certification only; persistent owner switches for DNS/link/files/warranty verified across reload and public client view; pending device shows certification confirmation and waiting message without UDID. Six tests passed; desktop/mobile checked. No publishing or real-iPhone profile installation performed.

- [x] Redesign existing website presentation in black/red cybersecurity style, preserve logo shape and all content/flows; desktop/mobile home, unlock, login, licences and authenticated panels verified without overflow or runtime errors. 19 regression tests passed; no publishing or backend changes.

- [x] Build separate licensing purchase, owner login and management screens; 15 €/7 days and 60 €/30 days, manual renewals; creation, suspension, reactivation and customer lookup verified with owner session. Existing download panel untouched. Tests passing.
- [ ] Complete a preview test purchase/renewal: Stripe checkout rendered but card fields could not be driven in two browser attempts; owner can test in /licences with 4242 4242 4242 4242, future expiry and any CVC. Paid fulfillment and same-code renewal remain unverified end-to-end.
- [x] Reconstruct native VCAMPRO 1.3 with French activation, HTTPS live-license checks at foreground/protected commands, preview, rotation, mirror and disable; restore Clang/iOS SDK/ld64.lld/ldid/dpkg-deb and deliver VCAMPRO_App_1.3.deb. Source and reproducible build retained in native/vcampro. Native authorization tests and 8 website license/webhook tests passed; logo/icons unchanged; original camera tweak untouched and remains required.
- [ ] Publish website license routes and test VCAMPRO 1.3 activation and renewal on a jailbroken iPhone. Primary-domain verification returned 404; local endpoint correctly rejects nonexistent license with HTTP 200. No device binding or full independent-tweak license enforcement implemented. Actual app installation, permissions, transformations and camera capture await iPhone testing; blocking companion controls alone cannot stop the unchanged camera tweak.

- [x] Translate all site screens, messages and date formatting into French without changing password rules; verify home, login and authenticated owner panel.

- [x] Apply the owner's VCAMPRO INSTALLER logo on the site and favicon, and match the accent to its cyan color.
- [x] Restore dependency downloads and verify the logo on the home and login pages, including the mobile header and favicon.
- [x] Add the owner's permanent test code 170-214 and make the middle dash appear automatically while typing; verify unlock, masking and rejection of a wrong code in the preview.
- [x] Add a 10 € button to buy a 10-minute code generated automatically after payment.
- [x] Add a button that shows a purchased code again in the same browser while it is still valid, and hides it once the code has been used or has expired.


- [ ] CERTIFICATE (future idea, NOT to build now): one Safari link that installs the Apple provisioning profile (UDID saved automatically to the developer account), then a "Baixar o KSign" button appears on the same page to download KSign. User confirmed the name and the joined flow.

- [x] Review SEO foundations and add a router-derived public sitemap, excluding owner, auth and purchase flows.
- [x] Add the VCAMPRO INSTALLER DNS profile with the owner's logo and site shortcut, downloadable only after a valid code through a 10-minute signed link.
- [ ] French VCAMPRO camera menu: VCAMPRO_Virtual_Camera_1.1.0.deb has French menu only for arm64 App Store apps; home screen/Apple apps stay Chinese. Blocked on a Mac with Apple's arm64e linker; waiting on owner test inside an App Store app.
- [ ] VCAMPRO home-screen app: VCAMPRO_App_1.2.deb built (arm64: choose, preview, rotate 90°, mirror, disable; only edits temp.mov). Untested on iPhone; waiting on owner test.
- [x] Device certification: /appareil captures UDID, owner panel lists devices and publishes signed IPA, client gets 1-click install. Real iPhone test pending after publish.
- [x] Reseller panel with prepaid credits, QR/link certification (1 credit per device, 5-month warranty); owner manages resellers and credits in admin. Real iPhone scan pending.
- [x] Credit purchase checkout shows its own item name "Crédits revendeur VCAMPRO" (own Stripe product/price, tax code set, both payment modes) instead of the access-code name; embedded checkout rendered and verified in preview.

- [x] Simplify administrator navigation and device list with sidebar, one site/reseller selector, status counters and collapsed actions; verified with owner session on desktop/mobile without overflow or runtime errors, seven device-status tests passed. No publishing performed.

- [x] Record the client's phone number per device in the owner panel (new customer_phone column, shared validation rules, saved from the device row and shown in its summary line); 61 tests passed and save/reload/restore verified with the owner session on desktop without console errors. No publishing performed.
