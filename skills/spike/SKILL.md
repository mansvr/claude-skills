---
name: spike
description: Run a time-boxed experiment that answers one unknown before building. Use when a plan depends on an unverified behaviour of a tool, library or API, e.g. "does X export Y", "is Z thread-safe", "does this function exist in version N", or when the user says /spike.
argument-hint: "<the question, as a yes/no>"
---

# Spike

A spike settles one unknown with the real tool, before the real work. It ends in a **yes/no answer with evidence**, not a feature.

1. Number it: list `spikes/` and take the next `NNNN`. Folder: `spikes/NNNN-<slug>/`.
2. Write the **question** as yes/no, and **why it matters** (which part of the plan depends on it).
3. Write the smallest script that answers it, run headless where the tool allows (a batch or background mode, a factory-default profile). Generate test data inside the script; never touch the project's source files.
4. Run it. Save machine output to `spikes/NNNN-<slug>/out/` (`result.json` plus any artifact). Record the exact tool version.
5. Write `README.md`: Question · **Answer** (one bold line) · Evidence table · What else we learned · Decision or next spike · **Claims updated**: search the repo for every comment, note or spec that stated the claim and correct each one in the same commit.
6. If the answer changes a choice that is hard to reverse, propose a decision record and ask the user.
7. Time-box: if it isn't answered in about three attempts, stop and report what is blocking.
