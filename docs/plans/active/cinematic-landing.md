# Cinematic landing — review prototypes

## Scope and review boundary

Three local, browser-viewable directions at `/design/cinematic/archive`, `/design/cinematic/ratio`, and `/design/cinematic/edition`; comparison at `/design/cinematic`. Production `/` and analytical routes remain unchanged. No commits, pushes, PRs, publication, data refresh, or new dependencies. The user selects a direction before production integration.

Read AGENTS, Product Vision, Architecture, Roadmap, the application visual identity plan, existing landing/demo implementation, and installed Next.js layouts/pages and client-boundary guides. New brief supersedes the earlier Field Notes palette for these previews only. Sites skill used in local-only mode. No frontend-design or Taste skill is available in this session.

## Reference inspection — 26 November 2026

Primary: https://www.focusindustries.tech/ . Secondary: https://www.gofundme.com/kind-50 . Inspected live with the browser, screenshots and successive scroll positions, not just source text. Inspected the primary at narrow/mobile and desktop widths. A supplied 267 MB MOV exists at `docs/design-references/focus-industries.mov`; it was not decoded, so observations below refer to the live site.

### Focus Industries

- Near-black continuous stage, full-bleed subdued landscape and moving drones. Visual depth comes from foreground subjects moving independently of the ground. The opening begins with an almost empty black stage and letter/word revelation, then resolves into a scene with a massive lower/right headline. Supporting text stays small at lower left. This is emphatically not a conventional copy/illustration split.
- Tiny fixed corner brand and contact link leave almost all the viewport to the composition. Navigation remains light and overlaid rather than in a boxed header.
- Computed desktop typography: General Sans, hero approximately 156 px / 140 px at 1440 px width, weight 600. Secondary feature headings about 45 px / 40.5 px, weight 400; contact about 13 px. Proportions and tight leading matter more than a particular font. Use existing Geist, avoiding a new font dependency. Increase small functional text for accessibility.
- A roughly two-thirds-width light technical poster rises out of the black field as a complete object. Oversized black title, restrained dateline, illustrated specification rows and units. Surrounding darkness makes the document itself the contrast event; it is not a white section with cards.
- Statements occupy alternating grid positions with small image fragments and very different amounts of negative space. Text brightens progressively. Several statements share one continuous stage.
- Product gallery uses separated subjects at different scales and offsets, then transitions to environmental imagery. The heading and descriptive columns are composed independently of the objects. Some live gallery imagery appeared as dark placeholders during inspection; exact hover deformation and asset-loading behavior were not reliably observable.
- A later scene fills the viewport with aerial ground and a much larger drone. Text passes over it at alternating positions: the environment ties the narrative together.
- Mobile reorders the hero: imagery first, then a left-aligned compact multiline headline and description. The fixed corner navigation survives. The desktop composition is not simply scaled down.
- Opening and scroll intermediates were captured, but tool-driven snapshots cannot establish frame-perfect easing, frame rate or exact choreography duration. Do not claim to reproduce its animation engine or copy its code.

### GoFundMe Kind 50

- Giant title overlaps an animated circular procession of portraits. Subjects and words form one composition rather than separate illustration and headline regions.
- The story button advances into a cream composition with portraits at different depths/positions and progressively emphasized text. Observed portrait positions changed between frames. The transition reuses subjects to maintain continuity.
- Story browser exposes drag/arrow-key instructions and a separate story link. Adapt the principle of keyboard-accessible visual exploration, not the portrait ring, brand colors or assets.
- Cookie overlay partly obscured lower content; exact story-carousel drag physics were not verified. No claims about its implementation libraries.

## Three original treatments

### Session archive

An engraved field of synthetic session-volume marks. Rows are separate research observations, columns successive sessions; a selected strip becomes a legible volume study. Sweeping reveal, independent field drift on scroll, large low-set headline. Most closely adapts Focus's environmental depth without an invented physical object. Archive texture is explicitly illustrative, not a real market map or engine signal.

### Relative scale

An enormous `2.40×` typeset as the visual subject, with baseline/current volume strips and a user-selected observed volume. Type reveals through a horizontal shutter; a proportional comparison makes the number tangible. Light opening, black interlude, light report. Adapts the reference's scale and GoFundMe's overlapping text/subject relationship. Shared existing relative-volume function supplies the displayed ratio.

### Research edition

An off-white editorial opening: cropped oversized research title, specimen table and black inset measurement plate, all aligned as a complete printed edition. The document is the scene rather than a floating application screenshot. Masked table assembly and opposing text movement. Adapts Focus's technical poster as the first impression. Most restrained and closest to analytical publishing.

## Shared narrative and implementation

Each direction continues through a complete light research report, asymmetric evidence statements, a coordinated capability selector, a sticky historical-baseline scene and restrained closing. Four product destinations remain `/market`, `/screener`, `/watchlist`, `/learn`. All numbers are synthetic and visibly identified; no provider observations are redistributed. Completed-session/delayed data positioning and interpretation limits remain visible.

Use route-scoped CSS Modules and one narrowly scoped workspace-shell bypass for `/design/cinematic`. Native scroll, CSS transforms/clips and one requestAnimationFrame-throttled scroll handler; no GSAP/Lenis needed for these prototypes. Reduced motion and a manual motion toggle remove pinned/transformed sequences while keeping all content available. No unbounded autoplay. Interactive gallery works by click, pointer focus and keyboard; actual destination links stay explicit.

## Validation

Implemented all three openings with a shared downstream research narrative. This keeps the review focused on opening art direction while making the full scroll experience available in each study. No production direction was selected.

Browser inspection: 1100 × 850 desktop, 768 × 1024 tablet, and 390 × 844 mobile; reference inspected at 1440 × 900 and a narrow mobile viewport. Saved opening, report, gallery, history and closing captures under `cinematic-review/`. Three opening treatments have distinct type scale, background balance and motion, while the report and method retain continuity. The archive is closest to the reference's dark immersive stage; ratio is most immediate and interactive; edition is most editorial. The originals remain more cinematic through filmed terrain and continuously moving subjects; these intentionally use original analytical material, not copied imagery or simulated drones.

Corrections from browser review:
- Moved route direction constants outside the client module so server static generation can consume them.
- Replaced fully-clipped IntersectionObserver targets with bounded viewport checks in the throttled scroll callback. The original clipped targets never entered the observer's intersection region.
- Retained 20 prior observations separately from the user-selected volume; verified 40M → 0.80×, 80M → 1.60×, 120M → 2.40× throughout the report and historical scene.
- Changed report interpretation to neutral “Volume measures participation” so the lower-volume selection is not implicitly described as elevated.
- Increased contrast of inactive historical explanation steps and added polite announcements to the changing ratio.

Verified all four capability selections (including keyboard Enter), selected states and explicit destination links; manual motion pause switches to an unpinned, fully visible reading flow. Mobile opening/content widths do not overflow. Native End scrolling reaches the closing. No provider or database calls were added by previews. Artwork is inline SVG; no third-party imagery, animation runtime, new fonts or packages. No controlled frame-rate/performance benchmark was run, and operating-system reduced-motion was not toggled; the media-query and runtime preference paths are implemented, with the equivalent manual disabled-motion layout exercised.

275 existing tests pass. Lint and typecheck pass. Standard `pnpm build` fails in this environment because Turbopack cannot bind a build worker port (`Operation not permitted`), including an escalated retry. `pnpm exec next build --webpack` succeeds with all three prototype pages statically generated. The ordinary Turbopack build remains an environment verification limitation, not a passing check.

## Review captures

The screenshots below are local review evidence only; reference imagery is not used by the implementation.

| Focus opening | Session archive opening |
| --- | --- |
| ![Focus reference](cinematic-review/focus-desktop.jpg) | ![Archive prototype](cinematic-review/archive-desktop.jpg) |

| Relative scale | Research edition |
| --- | --- |
| ![Ratio prototype](cinematic-review/ratio-desktop.jpg) | ![Edition prototype](cinematic-review/edition-desktop.jpg) |

Comparison: Focus places an enormous headline low/right over a dimensional landscape. Archive retains the low-set asymmetric headline and independent foreground/background movement, but substitutes a field of synthetic observations. Ratio promotes a meaningful measurement to the scale of the reference headline; the control changes the same observation throughout the page. Edition moves the reference's technical-document concept into the opening and uses an offset black plate instead of environmental imagery. Neither ratio nor edition attempts to reproduce Focus's exact first scene.

## Review instructions

Open `http://localhost:3100/design/cinematic`. Choose each study and scroll from top to bottom. In Relative scale, change observed volume; in the capability gallery, use pointer, click or keyboard to select a product area. Use Pause motion for the static reading alternative. Choose the opening direction before any production integration. Existing development server was reused, not started or stopped by this task. Nothing committed, pushed, merged, deployed or submitted as a PR.

# Selected direction: Session Archive production implementation

27 November 2026. User approved Session Archive and explicitly authorized integration at `/`, retaining the original previews and prohibiting commits/pushes/PRs. Current branch `feat/session-archive-landing` predates the experiments; restored only the cinematic components, preview routes, plan and screenshot evidence from local `redesign/cinematic-landing`, without changing Git history or staging files.

## Refinement plan

- Keep the dark engraved archive, low-set asymmetric two-line headline and floating observation readout recognizable. Consolidate SVG marks into paths to reduce DOM cost without changing their pattern.
- Replace the review toolbar with restrained production navigation, existing account/session controls and an always-available motion toggle. Only `/` and `/design/cinematic` bypass the analytical shell.
- Tie the hero to an off-white observation document with a persistent session-strip motif, scroll-linked settling and staged internal reveals. Introduce a keyboard-accessible observed-volume control backed by the existing calculation.
- Recompose the explanation around the actual 20-prior/one-observed distinction rather than repeat large slogans and the same chart.
- Make the product gallery a dark, offset research composition with proper keyboard tabs and concrete miniature evidence views. Explicit links go to unchanged product destinations.
- Develop the historical scene as a large-scale extraction from the archive: baseline first, observed session second, interpretation last. Native scroll, no wheel interception, full reduced-motion/paused reading alternative.
- Close on contrasting off-white with a large research statement, clear next step, freshness/limits and an oversized wordmark. No new accent, generated decoration or third-party imagery.

Revisited the live Focus site, especially staggered technical information, poster entry and dark-stage continuity. The original reference findings still apply. Frame-perfect easing and the original proprietary implementation are not claimed. Original preview components remain unchanged to make comparison meaningful. New production component and stylesheet stay independent from experimental styles.

## Refinement pass and validation — 27 November 2026

Reviewed the rendered production page top to bottom at 1440 × 900 and 390 × 844, against the original `/design/cinematic/archive` prototype and the Focus Industries notes above. Earlier session-archive captures remain in `session-archive-review/`.

Corrections made after review:
- Hero exit is now a continuous handoff instead of a plain scroll-away. A `--hero-progress` scroll variable splits the two headline lines in opposite directions. The archive field scales up and dims, the observation readout rises faster than the field, and the field label and hero footer fade out first. Hover on the readout now moves only the number, so it no longer conflicts with the scroll transform.
- Replaced the single repeated clip-wipe reveal with two distinct behaviors. Statements reveal line by line inside individual masks, staggered by 110 ms (`lines.tsx`; each line keeps a trailing space for assistive technology). Measurements build session by session, with the observed bar arriving last (session strips and the report's volume study).
- History scene: moved the large `2.40×` away from the fully grown observed bar, which it collided with at full progress on both desktop and mobile.
- Method: separated the `+1` from the `20` in the lookback specimen.
- Mobile: the fixed motion control becomes a 44 px icon button with a visually hidden label, so it no longer covers links and captions.
- Footer: the oversized wordmark reveals in its own mask, and its mark rotates on hover.

Verified: original prototype routes still render. `/sign-in` and `/learn` keep the workspace header, and only `/` and `/design/cinematic*` bypass it. No horizontal overflow at 390 px. Pause motion turns off pinned/transformed scenes and leaves every reveal visible. No console errors.

Tests: added a Session Archive render test (synthetic labels, real destinations, 120 ÷ 50 = 2.40× calculation, range control, four tabs, delayed-data notice, no prediction language). The shared TSX test loader now stubs CSS Modules and resolves `next/navigation` for source imports. `pnpm lint`, `pnpm typecheck`, `pnpm test` (276 pass) and `pnpm build` pass.

Remaining improvements:
- Hero → document handoff is still two scenes. A stronger version would extract the highlighted archive column into the bridge session strip.
- The research gallery's off-white specimen panel is the closest element to a card. Consider integrating the specimens into the graphite field.
- The mobile hero leaves a gap between the navigation and the field label.
- Operating-system reduced motion was not toggled in the browser. The media-query path is implemented, and the equivalent manual pause path was exercised.
- `src/components/landing/signal-landing.tsx` is now unused by `/` but still exists. Remove it, along with its legacy test, once the new landing is accepted.
- Frame-rate profiling has not been run.
