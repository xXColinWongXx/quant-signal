# Field Notes workspace design

Extend the approved landing identity through the existing research application.

- Warm ivory base, sage panels, forest emphasis, terracotta evidence accents.
- Shared DM Sans interface, Geist headings/numbers and selective editorial serif accents.
- Full-width desktop workspace with bounded reading columns, compact squared controls,
  aligned data rows, clear borders and content-led card height.
- Market: editorial opening, dark session summary, light comparison workspace.
- Stock: generous history canvas, sage evidence rail, aligned metric groups.
- Screener: sidebar conditions alongside results on large desktops.
- Watchlists and authentication: same identity and controls, no invented data.
- Preserve provider calls, calculations, URL filters, auth and ownership behavior.
- Keep animation limited to short entrances/interaction feedback; respect reduced motion.

Validation: lint, typecheck, existing tests, production build; browser checks for
Market, Screener, stock, signed-out Watchlists and authentication at desktop/mobile.
Authenticated browser actions require an existing user session and are not fabricated.

## Verification

- Lint and typecheck passed; all 169 existing tests passed.
- Webpack production build passed (font fetch required network access).
- Browser review covered Market, Screener, KO stock analysis, signed-out Watchlists,
  sign-in and sign-up. No page overflow at 390px and 2560px.
- Verified 6M/candlestick switching and 20D return >= 10% screening (11 matches).
- Signed-in Account and Watchlist mutations were not exercised in the browser;
  existing isolated authentication/ownership tests passed.
- Changes remain uncommitted for design review.
