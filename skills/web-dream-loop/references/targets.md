# Locking the dream targets

A target is an exact frame the live page must match, not mood art. Store in `.dream-loop/targets/` as `<act>-<phone|desktop>.png` (+ `motion-<n>.png` for signature-motion keyframes) and describe each in `targets/README.md` (viewport, scroll position, what must match exactly, what may vary).

## Three sources, in order of preference per frame

1. **User-supplied** (a reference, a markup, a brochure spread). Use directly.
2. **Comp** (default for anything with text). The implementer, in comp mode, builds a static HTML page per frame at the exact viewport: real copy, real fonts and tokens, real images, the 3D/film shown as its poster or a render. No scripts, no motion. Capture it neutrally (`capture.md`). Image models garble type; a comp gets typography, grid and spacing exactly right, and its CSS becomes the implementer's starting point.
3. **Generated** (mood, 3D, light, material frames). Only with an image model connected (fal via dream-loop's `fal-batch.mjs`, codex `image_gen`, mflux on Mac, or another provider the user names). If the site already exists, capture it first and use that capture as the baseline input, prompting for a refined version (an improvement, not a divergence). Prompt for "a real browser screenshot of the website at 390x844" (or 1440x900), never "concept art", "mockup on a device" or "dribbble shot". Text in generated frames is not binding; layout, light and material are.

If none is possible, stop and ask the user for references or an image provider.

## Coverage

- Every act at phone and desktop (the phone set is the primary one).
- The first-five-seconds frames: poster/first paint, then the settled hero.
- The signature motion: 3–5 keyframes at known scroll positions.
- States the visitor will see: loading, the no-WebGL fallback for the hero, the video block before and after tap.

## Lock

Show the user the contact sheet of targets once. Their markups outrank the judge. After lock, a target changes only by an explicit "better dream" round or a user instruction; record the change in the run log.
