/**
 * The shop of the full version, in one place. Until the owner has made the
 * Stripe Payment Link (below) the parent area says "Vollversion bald
 * erhältlich" and shows no buy button.
 *
 * Plain values only: build/csp.js reads this file in Node as well.
 *
 * How it is sold. The seller is the operator named in the Impressum; the
 * payment runs through Stripe:
 *
 *   1. Shop: one Stripe Payment Link (a hosted checkout page; no Stripe
 *      script and no Stripe request in the app). "Jetzt kaufen" in the
 *      parent area opens it in a new window, with the reference of the
 *      consent to the immediate start as ?client_reference_id=wz1_…
 *      (lib/fullVersion.js checkoutUrlWithConsent).              → checkoutUrl
 *      On the link, in the Stripe dashboard:
 *        - one-time price 9,99 € incl. VAT
 *        - metadata  app = tolubi,  kind = full_version  (this is how the
 *          licence server knows the payment is Tolubi's)
 *        - after payment: redirect to
 *          https://tolubi.com/?kauf={CHECKOUT_SESSION_ID}
 *          (Stripe fills in the id; lib/fullVersion.js completeCheckout
 *          fetches the code with it and unlocks this device at once)
 *
 *   2. Licence server: our own. A function in the operator's Firebase
 *      project (repository training-optimizer: functions/lib/tolubiLicense.js,
 *      set-up steps in its LEGAL_TODO.md item 5a) makes a code
 *      (TOLUBI-XXXX-XXXX-XXXX-XXXX, up to three devices) for every paid
 *      checkout, sends it by e-mail and answers the app's checks:
 *        POST {licenseApi}/activate | /validate | /deactivate | /claim
 *
 *   3. The way there: through the app's own server. nginx on the server
 *      that serves tolubi.com passes /api/licenses/ on to the function:
 *
 *        location /api/licenses/ {
 *          proxy_pass https://<the function's host>/;
 *          proxy_set_header Host <the function's host>;
 *          proxy_ssl_server_name on;
 *          proxy_set_header X-Forwarded-For "";   # the family's IP stays here
 *        }
 *
 *      Same-origin: no CORS at all, and the Content-Security-Policy stays
 *      "own server only" (build/csp.js). The full block, with its rate
 *      limit, is in training-optimizer's LEGAL_TODO.md item 5a.
 *      Where there is no such proxy (a preview on GitHub Pages, npm run
 *      dev) a code cannot be checked: the app says "konnte gerade nicht
 *      geprüft werden" and locks nothing that was open.
 *
 * Going live, in this order: the function and the proxy are deployed and
 * answer; the Payment Link exists (checkoutUrl below); the
 * Datenschutzerklärung has its section on Stripe and the licence check
 * (draft: legal-drafts/datenschutz-vollversion.html, reviewed by a lawyer);
 * the AGB (public/agb.html) have their telephone number and the withdrawal
 * form (public/widerruf.html) is answered at /api/widerruf; then
 * paywall: true.
 */
export const FULL_VERSION_CONFIG = {
  // The paywall itself. false: every game is open for every child, no
  // padlocks, no "Vollversion" in the parent area, no licence check: the
  // app as it was before the free and the full version. Set it to true only
  // once the shop is live and the Datenschutzerklärung has its section on
  // Stripe and the licence check (draft: legal-drafts/datenschutz-vollversion.html).
  // For tests a device can turn it on (never off) with
  // localStorage.lumilearn_paywall = '1' (lib/fullVersion.js paywallOn).
  paywall: true,
  // the Stripe Payment Link (https://buy.stripe.com/…) — empty: "bald erhältlich"
  checkoutUrl: 'https://buy.stripe.com/fZu9AU71ob2Tfd43lF9Zm00',
  // checked against the answer's meta.store_id / meta.product_id when a
  // code is entered (an answer that is not our licence server's for this
  // product is refused); empty: not checked
  storeId: 'brozilla',
  productId: 'tolubi-vollversion',
  // same-origin: the app's own server passes it on (3. above)
  licenseApi: '/api/licenses',
  // The Android app (lib/platform.js) has no same-origin proxy: its pages
  // are served from inside the app. It asks the same proxy at its full
  // address, through Capacitor's native HTTP (capacitor.config.json
  // CapacitorHttp), so no CORS is involved and the policy names this one
  // origin (build/csp.js, cspFor({ native: true })).
  nativeLicenseApi: 'https://tolubi.com/api/licenses',
  // The Android app sells through Google Play Billing, never through the
  // Payment Link above (Play's payments policy): one one-time in-app
  // product, created in Play Console with this id (store/RELEASE.md).
  // The licence server turns a Play purchase into the same licence
  // (POST {nativeLicenseApi}/play, training-optimizer tolubiLicense.js).
  playProductId: 'tolubi_vollversion',
  // what the parent area says (the checkout itself shows the real price)
  price: '9,99 €',
  // The English app sells nothing on the web (no Stripe checkout: we are not
  // registered for VAT outside the EU). It names this price and links to the
  // Android app, which sells the full version through Google Play and then
  // shows a code that works here as well (the panel in the parent area).
  priceEn: '€9.99',
  playStoreUrlEn: 'https://play.google.com/store/apps/details?id=de.brozilla.tolubi&hl=en',
}
