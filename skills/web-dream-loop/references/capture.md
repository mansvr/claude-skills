# Neutral capture

The director captures; the judge only sees these. Same frame list as the targets, every round.

## Preferred: Playwright (`scripts/capture.mjs`)
Needs `playwright` + Chromium in the project (`npm i -D playwright && npx playwright install chromium`; ask the user first, it downloads a browser).

```sh
node <skill>/scripts/capture.mjs --url http://127.0.0.1:3100/ --frames .dream-loop/targets/frames.json --out .dream-loop/rounds/R3
```

`frames.json`: `[{ "name": "hero", "scroll": 0, "wait": 1500 }, { "name": "corte", "selector": "#corte", "wait": 2500 }, ...]`. Each frame is captured on a phone profile (390x844, DPR 3, touch, 4x CPU throttle) and a desktop profile (1440x900, DPR 2). The script also writes `metrics.json` (LCP, CLS, long tasks, transferred bytes, console errors, fps sampled over 2 s at each frame) and a `contact.png` sheet.

## Fallback: Claude in Chrome
1. Resize the window, then check `innerWidth` in the page; if it is not the intended width, open the page inside a same-origin wrapper with an `<iframe>` of the exact size, or report that phone capture is unavailable. Never pass a desktop capture off as phone.
2. Scroll by script to each frame, wait for the settle time, screenshot with `save_to_disk`.
3. Read metrics via `PerformanceObserver` (LCP, CLS, longtask) and `performance.getEntriesByType('resource')` in the page.

Note in the round folder which method produced the captures.

## Motion
For the signature motion capture 3–5 keyframes at the same scroll positions as the motion targets, plus fps over the move. A GIF is optional for the user, not for the judge.
