# Web design principles

A premium site is a sequence of composed screens that feels inevitable, loads fast on a mid phone, and makes the one action easy. Beauty and speed are the same job.

## Thesis
Name character, dominant gesture and movement. "Clean and modern" is not a thesis. "An ink drawing that becomes the building as you scroll, then steps aside for the film and the units" is.

## Hierarchy at viewport scale
- Judge each act as a screen, phone and desktop. One dominant element per screen.
- The first phone viewport says what this is and shows the dominant image. The action is one thumb move away from anywhere.
- Display/body ratio: about 4–7x desktop, 2.5–4x phone. A headline that reads like a paragraph has failed.
- Keep semantic roles apart: claim, support, data, label, action.

## Layout and space
- A real grid (columns + baseline), broken once per act on purpose. Group optically, never equal vertical intervals.
- One protected whitespace anchor per act. Measure 55–75 characters for reading text.
- Rejected defaults: SaaS hero (center title + subtitle + two buttons), logo strip, three feature cards, bento grid, testimonial carousel, chat bubble, glass cards, gradient blobs, glow, pill buttons.

## Typography
- Fluid scale with `clamp()`; leading per role (display 0.9–1.05, body 1.45–1.6); tighter tracking on display, open on mono/small caps.
- Two families at most, plus mono for data when the voice is technical. Framework font loader, `font-display: swap`, metric-matched fallbacks.
- `text-wrap: balance` on headlines, `pretty` on paragraphs; no hyphenation in display, labels, names, URLs, phone numbers. Tabular numerals in data.

## Color and material
- One accent per view, marking what matters now. Chapters (light/dark) change only when the subject changes.
- Contrast ≥ 4.5:1 text, ≥ 3:1 large display and UI marks.
- Paper, grain and ink live in the render (shader/post) at a scale that survives phone DPR.

## Motion
- One signature motion carries the concept; everything else quiet (400–800 ms reveals, one easing family, no bounce on architecture).
- Scroll-linked motion maps 1:1 and reverses. No scroll hijacking or snapping away from where the visitor scrolled; native feel on touch.
- Text is readable before it moves; never animate body text word by word.
- `prefers-reduced-motion`: cuts and static states, story intact.
- Transforms and opacity only; clean up triggers and listeners on unmount.

## 3D and WebGL
- The 3D is the subject, not a gadget; it tells what copy cannot.
- Poster first: a static image/SVG of the opening frame is the LCP; the canvas fades in on the same framing, no jump.
- Phone budget: model ≤ 4 MB transferred (meshopt/Draco + quantization), KTX2 or no textures, < 150 draw calls, DPR 1.25–1.5, no 4x MSAA, post at reduced scale, ≥ 50 fps on the signature motion.
- Fallback chain: no WebGL2 / weak GPU / save-data → poster + short clip or stills. Never a blank box.
- Pause when off screen or hidden; dispose on unmount. iOS tilt needs `DeviceOrientationEvent.requestPermission()` from a gesture; prefer touch-drag.

## Film and images
- Never autoplay with sound. Muted short loops may autoplay `playsinline`; the feature film plays on tap.
- Poster (AVIF/WebP) at the video's aspect; reserve the box.
- Long film: HLS from a video host. Short loops: AV1/H.265 + H.264, ≤ 2–3 MB.
- Images: AVIF/WebP, `srcset`/`sizes`, explicit dimensions, lazy below the fold, priority on the LCP image; art-directed crops per breakpoint when the subject matters.

## Phone first
Design the 390 px column first. Touch targets ≥ 44 px, primary action in the lower third, no horizontal scroll at 320 px, fixed UI never covers needed content. Prove WebGL, video and scroll feel on a real iPhone and a mid Android.

## Budgets
LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on a throttled mid phone (4x CPU, 4G). Critical-path JS ≤ ~150 kB gz; 3D and heavy libs after first paint. ≤ 4 font files on first load.

## Accessibility
Landmarks, one `h1`, ordered headings, keyboard path with visible focus, text equivalent near every canvas, `lang` on `<html>`, alt text that says what matters.

## Action
The CTA is part of the composition (a typographic line, a framed field, a WhatsApp link with a specific prefilled message). Repeat it at decision moments, not everywhere.

## Three scales
Contact sheet of the whole scroll (pacing) → each screen at phone and desktop (hierarchy) → detail at 100–200 % (type, edges, image quality, focus states, motion timing).
