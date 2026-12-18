---
name: harden
description: Harden a plan, spec or design before building it, by having a fresh adversary subagent (ideally a different model) attack its assumptions, revising, and repeating until no high-severity attack remains (max 3 rounds). Use when the user says /harden, "harden this", "attack this plan", or before starting any large build from a written plan.
argument-hint: <plan-file>
---

# /harden: adversarial hardening of a plan

Target: `$ARGUMENTS`, a plan, spec or design file.

## Why
A long conversation anchors on its own earlier claims. A subagent with a fresh context, and better still a different model, has none of that history. Let it attack the plan, fix what holds up, and bring the person a plan that has already survived a critic, so their time goes on the holes only they can see.

## Steps
1. **Set up.** `slug` = the target's file name without extension. Make `harden/<slug>/`.
2. **Round N: the adversary.** Start a fresh, read-only subagent (a different model from yours if you can choose one). Its brief, complete because it knows nothing else:
   - the target path, and the paths of earlier rounds' critiques and `CHANGES.md`;
   - where the settled decisions live (README, ADRs, decision log), with "attack how the plan applies them; don't reopen them";
   - the output: `harden/<slug>/round-<N>.json`, a list of attacks, each with `claim` (what the plan assumes), `attack` (why it may be wrong), `severity` (high / medium / low), `evidence` (file, line, doc or test) and `fix` (smallest change that would answer it).
3. **Triage (you, the main session).** For each attack: **accept** (revise the plan), **reject** (say why, with evidence), or **ask the user** (a real decision that is theirs). Don't accept attacks to please the critic; don't reject one without evidence.
4. **Checks to add every round**, whatever the adversary found:
   - every acceptance criterion can be checked by a test or a command, or says why not;
   - everything deferred names where and when it will be done;
   - "either/or" criteria say which phase decides them;
   - when the plan relies on a tool behaving a certain way, that behaviour has been seen, not assumed (if not, run a `/spike`).
5. **Revise the target** for accepted attacks. Append to `harden/<slug>/CHANGES.md`: round, attack (short), decision, what changed.
6. **Stop** when a round has no `high` attack left, or after 3 rounds. Show the user the hardened plan, the CHANGES table, the rejected attacks with reasons, and the questions that are theirs. Nothing gets built from the plan until they have seen this.

## Output
- `harden/<slug>/round-*.json` and `CHANGES.md`.
- The revised target file.

## Notes
- A round where every attack is rejected is a sign the brief was weak (too little context or the wrong files), not that the plan is perfect. Fix the brief and run it again.
- Sending the plan to another vendor's model sends your text to that vendor. Ask the user first.
