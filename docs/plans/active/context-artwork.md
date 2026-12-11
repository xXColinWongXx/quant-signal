# Landing artwork: From Noise to Context

Replace only the aerial hero background. Preserve the committed foreground and editorial composition. No Git operations beyond inspection.

## Architecture and provenance

Native WebGL 1, one persistent interleaved vertex buffer and one index buffer, one shader program, two draw calls (points and contours). No dependency, image/video downloads, database access or provider requests. The repository's market reads are server/database dependent and its checked-in demo history is synthetic; this installation therefore explicitly uses deterministic illustrative observations under the existing “Illustrative data · not live” disclosure.

48 fictional security lanes × 64 successive sessions = 3,072 observations. Each has 60 preceding synthetic simple returns before display begins. `zScore` from canonical analytics uses the preceding 60 returns and sample standard deviation, excluding the current return. X is security lane, Y is return z-score × 0.38, Z expands from a compressed session axis into full historical depth. Fine lines connect consecutive sessions within each security; reference rails mark z = 0 and ±2. These are reference deviations, not confidence intervals or a fitted distribution. A small deterministic subset of deliberately exceptional observations, each verified |z| ≥ 2, receives semantic stage green/red by actual return sign. This is not the full anomaly detector, an exhaustive set of triggered rules, or a forecast.

## Continuity and composition

48-second cycle. Quintic easing organizes at 4–12 seconds, brings in reference contours at 9–15, expands historical depth and camera perspective at 19–28, introduces color at 28–32, holds the final landscape, then releases contours and particles at 36–48. Particle identities and geometry buffers never change. Raw drift is periodic over exactly 48 seconds. A separate dispersal displacement makes the return path different from the organization path. Every visible envelope and camera angle joins continuously at the loop seam. The history weight resets only when its contribution is zero.

Camera yaw changes from −0.12 to −0.42 radians; pitch from 0.17 to 0.53, with eased stationary endpoints and return. Perspective division and depth attenuation establish spatial depth. No turntable, bloom or billboards beyond small antialiased points. Artwork sits above the unchanged headline with a dark lower mask.

## Lifecycle and performance

Capped DPR 1.5 desktop / 1 mobile; sustained slow frames reduce DPR to 1. Static vertex/index storage; no per-frame geometry uploads. RAF advances active elapsed time, so pause/resume retains the simulation and camera. Visibility and intersection observers stop work for hidden pages/offscreen heroes. Resize redraws the same state. Reduced motion draws the final state once; no-WebGL and context loss retain a server-rendered SVG landscape. Context restoration recreates GPU resources at the preserved time. Cleanup removes observers, listeners, RAF, shaders, buffers and program.

## Review / validation

Evidence in `context-artwork-review/`. Chrome desktop viewport 1440×900 and mobile viewport 390×844 (375 px content width after scrollbar) reviewed. No mobile horizontal overflow. Browser review caught and corrected cross-stage shader precision mismatch and SVG floating point hydration differences. Paused screenshots were byte-identical. Reduced-motion rendering at t=33 was also byte-identical across a timed check, exercised through a temporary component harness which was removed. Forced WebGL context loss revealed the static SVG. Route navigation back to the landing page remounted the renderer successfully. Offscreen scrolling stopped elapsed simulation time.

The complete cycle was sampled at active elapsed times 1.65, 8.84, 17.03, 25.24, 33.40, 43.64 and 49.78 seconds. Screenshots cover raw observations, organization, statistical reference, historical depth, exceptional returns, dispersal and the return to raw observations. Contours were refined to dissolve before dispersal produced crossing lines; exceptional points were kept small but made legible with canonical semantic colors. Final desktop and mobile screenshots were recaptured after that refinement.

- `pnpm lint`: passed.
- `pnpm typecheck`: passed.
- `pnpm test`: 342 passed.
- `pnpm build`: blocked by environment: Turbopack CSS worker cannot bind its local port (EPERM), including the escalated retry.
- `pnpm build --webpack`: production build passed, including static landing-page generation.
- `git diff --check`: passed.

## Remaining limitations

This is illustrative artwork, not a plot of recorded market events. Only a selected subset of exceptional returns is colored. GPU performance was reviewed on desktop Chrome with responsive emulation, not a physical low-end phone or Safari. The browser automation activates tabs during inspection, so hidden-tab suspension is implemented but was not independently verified at runtime; offscreen suspension was verified. Reduced-motion component behavior was tested, but an operating-system preference toggle was not exercised. Context-loss fallback was verified; a device with WebGL entirely unavailable was not separately available. No full-frame-rate cycle recording was produced; phase screenshots and a timed full-cycle review are supplied. No changes were committed or pushed.

## Follow-up: immersive scale

At the user's request, enlarged the perspective projection by 68% on desktop and 48% on portrait screens, centered it vertically, and softened the lower mask so the landscape extends behind the foreground across the hero. Reduced the headline from 8.7vw to 5.2vw on desktop and 10.4vw to 8vw on mobile, retaining its two lines and anchor. The static fallback receives matching enlargement. Desktop/mobile browser evidence: `expanded-desktop.jpg` and `expanded-mobile.jpg`; these supersede the initial composition screenshots.


## Follow-up: incremental dot visibility

Increased base point diameter from 1.7 to 1.9 CSS pixels before depth/DPR scaling (about 12%). Added one red and one green highlight from existing qualifying observations, bringing the total from six to eight; underlying returns, geometry, timing, and color saturation are unchanged. Both additional observations still meet |z| ≥ 2.

## Follow-up: clearer anomaly stage

A second incremental adjustment raises the base diameter from 1.9 to 2.05 pixels (8%). One additional positive and negative qualifying observation brings highlights to ten. During the color stage, highlighted points have a slightly larger, opaque core and a small size increase; canonical semantic colors remain unchanged. Contours now draw before points, preventing gray lines from blending over the colored endpoints. No glow or pulsing was added.

## Follow-up: clarify the research narrative

The hero now links directly to `/market` as “Explore market activity”; the relative-volume teaching section remains below. Earlier sessions unfold before later sessions during the 17–26 second historical transition. Zero-deviation reference rails are stronger than the ±2 rails and ordinary contours. At 30–33 seconds, security lane 22 and its session-31 positive exception gain emphasis: a neutral segment joins the existing point to z=0 at the same security/session coordinate. The segment and highlighted trace are also present in the static fallback. This remains a selected illustrative comparison, not an exhaustive anomaly classification.

The completed colored landscape holds from 29–39 seconds. Its focal emphasis and structural lines dissolve from 39–42, before particle dispersal at 42–48. The existing 48-second period, periodic raw drift, persistent IDs, semantic colors and ten highlighted observations remain intact. Camera projection eases slightly wider during historical inspection (desktop 4.2→3.7, portrait 2.45→1.8) to keep the central focal observation and its baseline visible while retaining the immersive field. Peripheral landscape cropping remains intentional on portrait screens.

Browser review: WebGL initialized successfully; captured historical transition and focal stage at desktop 1440×900 and portrait 390×844. The central deviation segment is visible at both sizes. Hero link destination verified as `/market`. Evidence: `narrative-history.jpg`, `narrative-final.jpg`, `narrative-mobile.jpg`. Phase regression coverage includes the ten-second hold, focus envelope, loop seam, and bounded transition rates.

## Follow-up: unmistakable investigation trace

Replaced faint emphasis with a bright, approximately 3-CSS-pixel trace through the focal security's prior observations only. It draws toward the exceptional observation during seconds 29–33, then a neutral deviation segment extends from that observation down to z=0 during seconds 33–36. A short baseline tick makes the endpoint recognizable. The surrounding ordinary points and contours dim, while all ten semantic-colored observations remain visible. The final composition remains until the existing fade at 39–42 seconds. Reduced motion uses the completed investigation at t=37; SVG fallback carries the thicker trace and baseline marker.

Thickness is rendered with five crisp pixel-offset passes over the small selected index range, avoiding unreliable WebGL lineWidth support. The main field still shares its original vertex buffer; no blur, bloom or new particles. Active investigation adds ten small line draws plus one focal-point draw. The selected trace excludes sessions after the focal observation. Browser review confirmed substantially stronger contrast on desktop 1440×900 and mobile 390×844; screenshots `strong-trace-desktop.jpg` and `strong-trace-mobile.jpg` precede the small baseline-tick finishing adjustment.

## Follow-up: camera separation and editorial cleanup

Inspection camera eases to yaw −0.92 / pitch 0.75 during seconds 27–30 before the trace draws (30–33). Descent follows at 33.5–36.5, while the final ascending trace segment quiets. The baseline marker now grows in place at 36.5–37.5, after descent, rather than traveling down with the line. Reduced motion and SVG fallback use the inspection angle; the static GPU frame is t=38. Tests verify camera-before-trace and descent-before-marker ordering. Desktop/mobile screenshots: `camera-baseline.jpg`, `camera-mobile.jpg`.

At the user's explicit request, removed standalone landing-page captions: the hero descriptor and illustrative-data line, the repeated report eyebrow and synthetic-example label, the gallery specimen label rows across all tabs, the synthetic-history caption, the detached missing-history slogan, and the footer descriptor. The report heading, chart labels, calculations, methodology text and accessible chart descriptions remain. Hero CTA stays right-aligned after removing its neighboring captions. This supersedes the original request to preserve the visible hero disclosure; data provenance remains documented here.
