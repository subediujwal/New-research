# All-Pages Dark Theme Audit — 2026-12-25

## Objective
Make the complete New Research website use the same dark workspace appearance as its homepage, across every in-app view and responsive breakpoint.

## Target and release path
- Render static site: `new-research-market-dashboard`.
- Live URL: https://new-research-market-dashboard.onrender.com
- Connected repository/branch: `subediujwal/New-research` / `website`.
- Auto-deploy is enabled on commits to `website`.
- The separate `subediujwal/crypto-live-data-network` PR #105 is not the repository connected to this frontend service.

## Source review
Reviewed `src/App.tsx`, `src/style.css`, `index.html`, `scripts/audit-research-ui.mjs`, and the website build workflow.

The stylesheet already contained dark surfaces for the main workspace, sidebar, header, cards, tables, research views, data-source view, audit report cards, TradingView embed, and coin-profile candlestick chart. The remaining hardening work makes dark mode a site-wide contract rather than relying only on component-specific declarations.

## Implemented
- Added shared dark design tokens and forced `color-scheme: dark` for browser-native controls.
- Explicitly unified the root document, React root, shell, main content and all page containers on the dark background.
- Set dark backgrounds and readable text for inputs, textareas, native select options, dialogs, menus, code/preformatted blocks and tables.
- Added visible keyboard focus styling, readable placeholders, selection styling and dark scrollbars.
- Prevented a device/browser light color-scheme preference from switching the site into a light appearance.
- Added automated source-level assertions for the shared page background, native controls, overlay surfaces, focus visibility and light-OS preference.
- No market-data logic, signal calculations, credentials, paid services or trading functionality were changed.

## Routes covered by source structure
- Overview / homepage.
- Research insights.
- Data sources.
- Published audit reports.
- Individual Futures coin profile, including candlestick chart and research sections.
- Responsive layout includes existing tablet and mobile breakpoints at 1050px and 700px.

## Verification and deployment
- Source edits committed to the Render-connected `website` branch:
  - `57c3e06872a5ed49f9acea79bda1b71dc82b4fea` — shared all-pages dark theme.
  - `c47235e50869c24dead7326207cd7eeaf01c95c1` — initial theme regression checks.
  - `559da30f775a3b85486d3217c4dff2745cd7af19` — simplified regression assertions.
- Render confirmed the CSS commit `57c3e068...` reached `live`.
- Exact-head GitHub Actions run for `559da30f...` was still running at the time of this audit. Do not report CI as passed until it completes successfully.
- Browser-level visual inspection on desktop/iPhone Safari was not available in this execution environment. The live deploy state is verified from Render; pixel-level rendering is not independently certified.

## Remaining verification
1. Confirm exact-head GitHub Actions `Website build audit` passes (`npm test` and `npm run build`).
2. Confirm the final queued Render deploy for the exact tested commit reaches `live`.
3. Open the live website on desktop and iPhone/Safari and visually inspect Overview, Research insights, Data sources, Audit reports and a coin profile, including native select/menu states if present.

## Scope and safety
No spending, paid infrastructure, production API changes, secrets, or exchange-order functionality were introduced. The Render static site was already configured for automatic deployment from the `website` branch; this task changed only the frontend theme and its regression audit.
