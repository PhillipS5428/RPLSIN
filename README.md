# RPLSIN storefront

A catalog-first clothing website based on the static HTML/CSS/JavaScript Netlify template. The storefront reads products from Printify through a Netlify Function; the Printify token never goes to the browser.

## Connect Printify

1. Create a Printify API store and a personal access token with product-read access. Find the shop ID using the [Printify Shops API](https://developers.printify.com/#retrieve-a-list-of-existing-shops).
2. Set these **server-side** environment variables in Netlify (and in your local Netlify environment for development):
   - `PRINTIFY_API_TOKEN`: your Printify personal access token.
   - `PRINTIFY_SHOP_ID`: the numeric ID of the shop to display.
   - `STORE_CURRENCY`: the ISO 4217 currency code for your product prices, such as `USD`. Defaults to `USD`; set this to match your shop before publishing.
3. Add clothing products, enabled variants, prices, and mockups in that shop. The catalog displays products with `visible: true`, including products not otherwise published to a sales channel. Printify defaults visibility to true, so review your shop and set products you do not want displayed to `visible: false` before connecting it.
4. Deploy the site to Netlify. The function pulls products on demand and caches successful responses for 60 seconds. Only visible products and enabled variants are exposed. Unavailable variants are not listed as available.

Never put the token in frontend code or commit it to the repository. With missing credentials, the catalog shows an unavailable state rather than sample products.

The home page spotlights the first product with an available enabled variant. The shop page loads every catalog page before filtering and sorting, so results cover the full collection. Size filters use Printify's size options and only match available enabled variants; price sorting uses each product's lowest available price. To include a product in the men's or women's filter, add a Printify product tag of `Men`, `Women`, or `Unisex` (unisex appears in both filters). Untagged products remain visible under Everyone.

## Development

Use Node.js 22.13 or later. Run `npm install`, copy `.env.example` to `.env`, and set the Printify values locally. Run `npm start` to start Netlify Dev, which serves both the site and the `/api/products` function route. The site can be viewed without credentials, but the catalog will not load until they are configured. Never commit `.env`. Run `npm test` for the focused function tests and `npm run build` for syntax checks.

## Scope

This version is a browse-only catalog. The account and cart buttons display coming-soon messages; accounts, shopping carts, and checkout are not implemented. It does not collect payment, place orders, or write data to Printify. Checkout, order submission, shipping, taxes, and Printify write operations require a future integration. The store owner must supply and review policies and contact information before launching a commercial site.
