# TechShopniRevs

A dark, glass-inspired gadget shop with 19 products across audio, desk, power, and photography: frosted navigation, full-bleed product photography, quick views, live category/search filters, a slide-in bag, and a compact checkout flow. The photos are free Unsplash images saved in `assets/` so the storefront doesn't depend on a third-party image host. Prices and inventory come from COBOL; COBOL validates each order and calculates line subtotals, 8.25% tax, and totals in cents.

The UI is an original design, not an Apple product or Apple-branded shop. This is a demo storefront: it doesn't take payments or save orders.

## Run in GitHub Codespaces

The dev container installs Node.js and GnuCOBOL. On first open, it runs `node --test`; the COBOL integration tests compile and run as part of that check. The `Start TechShopniRevs` task starts the app when the workspace opens. Codespaces forwards port 3000 and opens the storefront; the port is configured public for this demo.

To start it manually in the Codespaces terminal:

```sh
node server.js
```

The server compiles `src/store.cob` on startup and binds to `0.0.0.0:3000`. To share the live preview, the Codespace must be running and its port visibility must be Public. Codespaces is a development preview, not permanent hosting: the app stops when the Codespace is stopped or suspended, and its forwarded URL is not a permanent production domain.

## Local requirements

Node.js 18+ and GnuCOBOL (`cobc`). On Debian/Ubuntu, install GnuCOBOL with `sudo apt install gnucobol`, then run:

```sh
node --test
node server.js
```

## API

- `GET /api/products` runs the COBOL catalog operation and returns names, prices, exact stock counts, and local photo/credit metadata.
- `POST /api/checkout` accepts `{"items":[{"sku":"FIELD-02","quantity":2}]}`. COBOL validates products, duplicate lines, quantities, and inventory, then returns line subtotals and the calculated order totals. Invalid orders return HTTP 422.

## References and photo credits

- The visual direction references the product-first layout and generous product imagery on the [Apple Store](https://www.apple.com/), without copying its branding or artwork.
- [Unsplash License](https://unsplash.com/license). Each product image links to its Unsplash photo page in the store; photographer credits appear on each card.
- GitHub's [Codespaces port-forwarding guide](https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace) describes how forwarded ports can be shared publicly.
