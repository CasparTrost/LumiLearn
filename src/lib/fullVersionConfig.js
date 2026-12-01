/**
 * The shop of the full version, in one place. The owner fills this in once
 * the Lemon Squeezy store is set up (see the steps below); until then the
 * parent area says "Vollversion bald erhältlich" and shows no buy button.
 *
 * Plain values only: build/csp.js reads this file in Node as well.
 *
 * Setting up (Lemon Squeezy dashboard, https://app.lemonsqueezy.com):
 *   1. Store → Settings: the store's id is in the URL / under "Store ID"  → storeId
 *   2. Products → New product, "Single payment", 9,99 € (prices include VAT
 *      in the EU checkout), "Generate license keys" on, activation limit
 *      e.g. 5, "License length: unlimited"; publish.
 *      Its id ("Product ID", in the product's URL or via Share)         → productId
 *   3. The product → Share → "Checkout URL" (the hosted checkout link,
 *      https://<store>.lemonsqueezy.com/buy/<uuid>)                        → checkoutUrl
 *   4. Test mode first: a test purchase gives a test licence key that
 *      works with the same License API.
 *
 * licenseApi: where the app sends the licence checks (activate, validate,
 * deactivate). Lemon Squeezy's License API needs no secret key. If a
 * browser cannot call it directly (no CORS headers in its answers; this
 * could not be tested from here), route it through the app's own server
 * and put the path here instead, e.g. with nginx on the Hetzner server:
 *
 *   location /api/licenses/ {
 *     proxy_pass https://api.lemonsqueezy.com/v1/licenses/;
 *     proxy_set_header Host api.lemonsqueezy.com;
 *     proxy_ssl_server_name on;
 *     proxy_set_header X-Forwarded-For "";   # the family's IP stays here
 *   }
 *
 *   licenseApi: '/api/licenses'
 *
 * (Same-origin: no CORS at all, and the Content-Security-Policy stays
 * "own server only".)
 */
export const FULL_VERSION_CONFIG = {
  // The paywall itself. false: every game is open for every child, no
  // padlocks, no "Vollversion" in the parent area, no licence check: the
  // app as it was before the free and the full version. Set it to true only
  // once the shop is live and the Datenschutzerklärung has its section on
  // Lemon Squeezy (draft: legal-drafts/datenschutz-vollversion.html).
  // For tests a device can turn it on (never off) with
  // localStorage.lumilearn_paywall = '1' (lib/fullVersion.js paywallOn).
  paywall: false,
  // https://<store>.lemonsqueezy.com/buy/<uuid> — empty: "bald erhältlich"
  checkoutUrl: '',
  // checked against the answer's meta.store_id / meta.product_id when a
  // code is entered (a key of another Lemon Squeezy product is refused);
  // empty: not checked
  storeId: '',
  productId: '',
  licenseApi: 'https://api.lemonsqueezy.com/v1/licenses',
  // what the parent area says (the checkout itself shows the real price)
  price: '9,99 €',
}
