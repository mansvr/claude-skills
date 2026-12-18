# claude-skills

Skills and subagents for [Claude Code](https://code.claude.com/docs/en/skills) that I built and use in real computational design work: websites for architecture projects, print delivery out of InDesign, and planning before a build.

| Skill | What it does |
|---|---|
| [web-dream-loop](skills/web-dream-loop/SKILL.md) | Build or redesign a high-end site by locking a target frame per screen, then looping build → neutral capture → fresh scored judge → revise until the live site matches the target on phone and desktop and meets its performance budget. Comes with three subagents in [agents/](agents/). |
| [indesign-delivery](skills/indesign-delivery/SKILL.md) | Deliver an InDesign document on Windows: save the user's edits, run a read-only preflight, export screen PDFs (spreads and pages; print PDF/X-4 on request), check them (pages, sizes, QR codes), and build a handover package with a sha256 manifest. |
| [harden](skills/harden/SKILL.md) | Have a fresh adversary subagent attack a plan's assumptions, revise, and repeat until no high-severity attack is left (at most 3 rounds), before anything is built from it. |
| [spike](skills/spike/SKILL.md) | Answer one unknown with a small, time-boxed experiment against the real tool, ending in a yes/no answer with evidence. |

## Install

Copy what you want into your Claude Code folders, either for all projects or for one:

```
# all projects
cp -r skills/web-dream-loop ~/.claude/skills/
cp agents/web-*.md ~/.claude/agents/

# one project
cp -r skills/harden skills/spike .claude/skills/
```

Then ask for it by name ("run a web dream loop on the homepage", "/harden PLAN.md", "/spike does the exporter keep normals?") or let Claude pick it from the description.

### Per-skill notes

- **web-dream-loop**: the three agents in `agents/` have a commented "Project context" block. Fill it in per project (brand file, audience, site path, which code is yours), or the judge has nothing to hold the site to. Captures use Playwright (`scripts/capture.mjs`). `references/learnings.md` holds the lessons from real runs, one line each; the skill adds to it.
- **indesign-delivery**: Windows only. It drives InDesign through COM with PowerShell (`scripts/id_run.ps1`), and needs Python 3 with PyMuPDF for the PDF checks (plus OpenCV for QR decoding). Copy `assets/delivery.example.json` next to your document and edit it; every key is in `references/config.md`. The preflight report covers fonts, links, resolution, overset, accent use, leftover placeholder text, hygiene and colour. Bleed, live-area and folio rules depend on each format, so add them for your own layout.
- **harden**: works with any plan file. If you let it send the plan to a second model from another vendor, that sends your text to that vendor.
- **spike**: works with any tool that can run headless.

## Skills I use and recommend (not included here)

These are other people's work; install them from their own repos.

- [dream-loop](https://github.com/achimala/dream-loop) by achimala: the target-and-judge loop web-dream-loop grew from.
- [Print design skills](https://github.com/Hugo2128/skills) by Hugo2128: concept designer, implementer and critic roles for InDesign work.
- [Matt Pocock's skills](https://github.com/mattpocock/skills): the grilling skills, for interviewing you about a plan until it's clear.
- [planning-with-files](https://github.com/OthmanAdi/planning-with-files): plans, findings and progress kept on disk across long tasks.
- [Anthropic's skills](https://github.com/anthropics/skills), including skill-creator.

## License

Apache License 2.0, see [LICENSE](LICENSE). Credits for the work web-dream-loop builds on are in [NOTICE](NOTICE).
