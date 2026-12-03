<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- App emails use the server-only managed template sender; preserve self-authenticated /lovable/ routes and never add email queues or tables, because delivery and suppression are managed by Lovable.
- Storefront category grouping is persisted in categories.storefront_group; shared storefront definitions drive home, shop, and admin selection without applying gold pricing to empty regulated categories.
- The platform assistant uses browser-only threads; its signed-in calls read only public data (catalog, regions, tokens, public sales), so customer records never enter model context.
- Coin prices are computed only in the database function `current_prices()`; orders go through `place_order()` so the client never sets a price.
- KYC status changes are guarded by the `profiles_guard` trigger; users can only submit (pending), admins approve/reject.
- UI strings live in `src/lib/i18n.tsx` (fa default, en) — add every new string in both languages.
- Sign-up never grants admin (handle_new_user only adds the user role); admins are added in user_roles by an existing admin, and has_role() only answers for the calling user, because caller-timed or caller-chosen privilege checks are exploitable.
- Live reference rates are pulled by the throttled public route `/api/public/refresh-prices` (pinged by visitors, ≤1 fetch/5 min, live mode only) and stored on `market` (incl. `board` snapshot); no cron needed.
- Payment gateway credentials live in `payment_gateways` with admin-only RLS; payment eligibility (enabled method + KYC level) is enforced inside `place_order()`.
- Invoices are created only via the admin-only `issue_invoice()` function for paid orders; numbering comes from a DB sequence.
- Non-gold products use `products.fixed_price` (toman); `current_prices()` returns it instead of the gold formula, so pricing stays database-owned.
- USD-priced products: toman = price_usd × (usd_rate + 20000), computed in current_prices().
- Every change to market.usd_rate/gold_usd_oz is logged to rate_history by a DB trigger; /rates reads it publicly.
- International shipping destinations/ETAs/costs live in shipping_rates (public read of active rows, admin-only writes) so the home shipping section is admin-editable.
- Digital product terms (validity, delivery_method, restrictions, refund) live on products; checkout shows them plus a USD price breakdown and requires accepting /rules.
- UI text overrides live in site_content (admin-only writes); I18nProvider merges them over src/lib/i18n.tsx defaults so admins can edit any string.
- Header/footer links live in menu_items (admin-editable, public read of visible rows); account/admin links stay in code because they depend on sign-in and role.
- Crypto prices come from OKX spot USDT tickers via the throttled public route `/api/public/refresh-crypto` (≤1 fetch/min) into `crypto_assets`; first run seeds all OKX pairs, afterwards only admin-listed symbols are priced.
- The legacy Zarinpal redirect flow is removed; no browser return route may settle an order, and payment callback origins come only from resolveCallbackOrigin (approved or request origin).
- OKX staking plan APYs refresh via `/api/public/refresh-invest` (throttled, ~6h) from OKX's public Simple Earn rate summary; only the managed cron schedule or a signed-in admin may call it.
- Ecosystem informational/legal pages use a validated `/ecosystem/$page` registry and bilingual site_content overrides; footer attachments and channel URLs use menu_items.footer_group so existing admin-only RLS protects edits without fabricated documents.
- Investment detail editing uses existing invest_plans fields with draft validation; displayed descriptions fall back to type-specific risk explanations, and investment requests must not be represented as a connected payment or custody service.
- Commerce display settings are public-read/admin-write; the USD-only flag hides equivalents without changing checkout amounts or historical prices.
- Investment activation is guarded in PostgreSQL by verified receipt, an active plan and an actual execution reference; the Payments tab records manual verification, not automatic custody or execution.
- Customer investment deposit reports use an owner-scoped RPC with separate unverified receipt fields; they never write paid amounts or execution state, preventing self-activation.
- Currency display quotes use USD fiat references and an independent USDT/USD quote before converting OKX USDT spot tickers; missing quotes remain unavailable, never assumed pegged.
- All `entities` imports are aliased in vite.config.ts to the single hoisted v6 ESM build (incl. legacy `entities/lib/*` paths), because the publish build does not keep nested copies of this package.
- Investor emails are sent only from server functions after the guarded DB write; the status email derives its stage from the stored row (never browser input) and goes only to the request owner.
- Home and /presale content (section order/visibility, item lists, token art, YouTube link, presale flag) lives in landing_sections/landing_items/landing_settings (public read, admin-only writes); headings stay in i18n `nh*`/`ps*` keys so the site-text editor can override every string.
- Launch switches in launch_controls turn on only when launch_ready() finds every required compliance_items row approved; reopening an item switches them off. Later sale/airdrop code must check them server-side.
- Tokens live in `tokens` (contract_address column-revoked, read via token_contracts()); geo_rules sets per-country allowed/waitlist/blocked; launch tables log to commerce_audit.
- Token pages read only `tokens` + `roadmap_items`/`token_documents` (null token_id = platform), so new tokens need no code; first visible token is featured.
- `token_waitlist` is interest-only, separate from eligibility; `geo_rules.sale_enabled` is DB-guarded (Allowed + legal reference), check it server-side.
- Admin uploads go to private `site-files`; `/api/public/file/<path>` signs a short link only while `site_file_is_public()` finds published content using it (admin previews sign via `useSiteFileSrc`), so unpublishing revokes access.
- Token sales live in presale_* tables; status changes, approvals, orders, payment verification and distribution go only through definer RPCs and guard triggers, because price, caps, supply, KYC, country approval and the launch switch must be enforced in PostgreSQL.
- Public presale pages read only presale_public_list()/presale_public_campaign() and customers read presale_my_orders(); presale tables are admin-only RLS so admin notes and unpublished data never leak.
- Sandbox (test) campaigns are immutable test-only: never public, admin-only orders, excluded from supply caps and never distributable, so QA never touches real sale data.
- Token-sale UI strings live in src/lib/i18n-presale.ts (spread into the i18n dict) to keep i18n.tsx manageable; every key still needs fa + en.
- The attached design-system copy under src/design-system/ is excluded from the project typecheck because its components link to the library app's own routes, which this app does not have; if app code starts importing those components, their links must first match real routes here.
- The platform assistant forwards only the newest customer message as a message; browser-held earlier turns go in as one quoted, unverified customer note, never with the assistant role.
- Admin CSV exports neutralize formula-leading text cells (toCsv), because exported fields include customer-entered text.
- Digital-only: place_order() requires an active gift_card_regions code for requires_region products and stores it on the order (server-validated; same price for all regions).
- Redeem guides are `redeem-*` ecosystem pages referenced by products.redeem_guide (admin-editable, indexable).
- Every route sets staticData.sitemap; /sitemap.xml adds ecosystem pages and visible tokens.
- Payments: create_payment()/beginPayment start all payments; only definer RPCs change payment status; orders become paid only via a completed payment (orders_payment_guard), so nothing marks money received unverified.

- Card/bank transfers use provider manual_receipt; only payment_admin_verify_receipt completes them (receipts are unverified claims). Methods have region + scopes; gift cards are KYC-exempt via kyc_exempt_sku().
- Invest deposits use only invest_method_usable() methods (real destination required).
