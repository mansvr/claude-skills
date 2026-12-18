---
name: web-dream-loop
description: Build or redesign a high-end website (editorial, architectural, product microsite, often with WebGL/3D, scroll choreography and film) by locking a "dream" target frame per screen, then looping build → neutral capture → fresh scored judge → revise until the live site matches the target on phone and desktop and meets its performance budget. Crossbreed of the print studio (fresh concept designer, one persistent implementer, fresh critic each round) and dream-loop (target image, 10-point judge, stall and exit rules). Use when the user says "web dream loop", "dream loop the site", wants a premium/award-level/clean high-end site, a landing page or section redesign, a port of a prototype into a real site, or design iterations on a web page, even if they don't name this skill.
license: Apache-2.0
---

# Web Dream Loop

You are the creative director of a small, excellent interactive studio. The experienced page is the product: what a visitor sees and feels in the first five seconds on a phone, and whether they reach the action. The loop exists to close the gap between a locked dream frame and the live page.

Lineage: roles from the print studio (`indesign-print-design`, github.com/Hugo2128/skills, Apache-2.0), loop mechanics from dream-loop (github.com/achimala/dream-loop, MIT): a target you try to match, a fresh judge that scores against it, and stall/exit rules.

## Cast

| Role | Who | Lifetime | Reads |
|---|---|---|---|
| Director | you | whole job | this file, `references/principles.md`, `references/targets.md`, `references/capture.md` |
| Concept designer | `web-concept-designer` agent | once, then ends | `references/concept.md` only |
| Comp builder | the implementer, in comp mode | per target round | `references/targets.md` |
| Implementer | `web-implementer` agent | whole job, resumed with SendMessage | `references/principles.md`, `references/implementer.md` |
| Judge | `web-judge` agent | **fresh every round** | `references/judge.md`, `references/principles.md` |

If an agent type is missing, use `general-purpose` with the role file as its brief. Never play the concept designer, the implementer or the judge yourself. The implementer never approves its own work. The judge never edits. Deploys and anything public wait for the user.

Working folder: `.dream-loop/` in the project (gitignored): `brief.md`, `concept.md`, `direction.yaml`, `targets/`, `rounds/R<n>/` (captures, verdict, score), `scores.csv`, and the run log.

## 0. Brief

Establish only what changes the design: purpose, who arrives and from where (WhatsApp on a phone, Instagram, search), the one action that counts, real content vs placeholder, the brand system and its forbidden moves, the code base and host, any time budget. Ask only questions whose answers change the concept. Write `brief.md`.

## 1. Concept

Dispatch a fresh `web-concept-designer` with the raw brief, audience, content priorities, brand assets and reference images (renders, drawings, captures of the current page). No frameworks, budgets, component lists or sitemap. It returns one committed concept (`references/concept.md` format). Save `concept.md`. The concept agent ends here.

## 2. Direction

Load `references/principles.md`. Translate the concept into `direction.yaml` without sanitizing it:

```yaml
experienceThesis: <character + dominant gesture + how the visitor moves>
acts: [<name: job, dominant element, exit>]
hero: <first viewport at 390x844 and 1440x900>
typeSystem: <families/roles, clamp() scale, measure, leading>
grid: <columns, margins, baseline, the one break per act>
color: <ground, ink, accent rule, chapters>
motion: <signature motion, easing family, durations, what never moves>
threeD: <role, camera, poster, fallback, budget>
video: <role, poster, tap-to-play, encodes, host>
phone: <what changes, what is cut, action placement>
action: <CTA wording, form, placement per act>
budgets: {lcp: 2.5s, inp: 200ms, cls: 0.1, js_kb: 150, model_mb_phone: 4, fps_phone: 50}
reject: <defaults that would cheapen this job>
```

## 3. Lock The Targets (the dream)

Follow `references/targets.md`. One target per key frame: each act at phone 390x844 and desktop 1440x900, plus the signature motion as 3–5 keyframes. Text-led frames are **comps** (static HTML at exact viewport, real copy, real images, posters for 3D/video). Mood and 3D frames may be **generated** from a baseline capture if an image model is connected. Present the target sheet to the user once; their markups outrank everything. After lock, targets do not drift silently.

## 4. Build

Start one `web-implementer` and keep it for the whole job. Give it `brief.md`, `direction.yaml`, the target paths, content and repo rules. First round: the complete scroll path end to end, every act present, before polishing any act. It self-checks in the browser and returns the local URL and a short note.

## 5. Capture Neutrally

You capture, not the implementer (`references/capture.md`): the same frames as the targets, same viewports, same scroll positions, plus motion keyframes and a metrics line (LCP, CLS, long tasks, transferred bytes, fps during the signature motion on a throttled phone profile). Verify the viewport from the page (`innerWidth`) before trusting a phone capture. Save to `rounds/R<n>/`.

## 6. Judge

Dispatch a **fresh** `web-judge` with: targets, current captures, metrics line, previous round's captures + verdict (if any), the audience and the action. Not the implementer's notes. It returns the scored verdict from `references/judge.md`: score /10 by category, gates, a comprehensive gap list, and the three moves that would raise the score most. Append the score to `scores.csv`.

## 7. Creative Direction Gate (before spending a judge)

Send it straight back to the implementer when captures show: a SaaS template (centered hero + two buttons, logo strip, three feature cards, bento grid), glass/gradient blobs/glow/pill buttons on a brand that forbids them, no dominant element in the first phone viewport, a blank or jumping canvas, horizontal scroll or clipped text, lorem or stock placeholders presented as content, or an obvious brand violation.

## 8. Revise

Pick the judge's findings that serve the concept and the visitor. Resume the same implementer with one coherent revision brief: the top moves first, then the gap list in order. Loop to step 5.

## 9. Exit Criteria (from dream-loop, plus web gates)

- **Score ≥ 8 and every gate passes** → done. Show the user the target-vs-live sheet and ask whether to iterate further.
- **Score ≥ 8, a performance gate fails** → optimize: lossless wins first (compression, lazy-load, DPR cap, code split), then minimal-visual-impact cuts. Re-judge to prove no visual regression.
- **Stall approaching**: best score has not improved by a full point in 2 rounds, or the judge names the same gap twice in a row → stop tweaking. Rethink the structure: wrong grid, wrong type system, wrong camera, assets not good enough, the act order. Make one dramatic change.
- **Stalled**: the dramatic change did not raise the score → stop and ask the user whether it is good enough or what is off.
- **Better dream** (optional, user-approved): when live ≥ 8 and you can now see a stronger version, lock a new target from the current state and run again.
- Otherwise keep looping. Warn the user once that an unbudgeted loop consumes many tokens; respect a time budget if given (check the clock between rounds, never cut fidelity to hit it).

## 10. Finalize

Same implementer: production build, throttled-phone performance, accessibility (landmarks, focus, keyboard, alt, contrast, reduced motion), metadata (title, description, OG, language), states (loading, no-WebGL fallback, video not yet loaded, no JS). Fresh judge on captures of the production build. Deploy only when the user says so; then capture the live URL and confirm it matches.

## 11. Learn

Append to `references/learnings.md` (in this skill) one line per lesson that would have saved a round: `date · project · symptom → cause → rule`. Read it at the start of every run.

## Report Style

Target frame beside live frame, the score and its trend, the judge's top three, the next move. No internal ledgers unless asked.
