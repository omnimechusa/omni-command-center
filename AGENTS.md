# AGENTS.md - read this before EVERY change (Tom, 12/19/26 9:06 PM)

Tom: "Codex should be keeping every single thing we have told it in mind as it goes. If it's forgetting past things when doing new things we will never finish this."

Forgetting a past instruction is the #1 failure on this board. It has caused reverts, the top bar moving between pages, and redone work Tom already approved. These rules apply to every Codex run, every round and every add-on, forever.

## 1. One memory file: RULES.md (repo root)
- RULES.md holds EVERY standing instruction Tom has given for this board: every TOM-BOARD-NOTES-*.md file in SharePoint "Claude outputs", every round prompt, every add-on, every REQUIREMENTS-*.md and REGRESSIONS-*.md. One line each, dated, with its source file.
- When notes conflict, the NEWEST wins. Mark the older line "superseded by <date>"; never delete it.
- A section is "LOCKED" when Tom has approved it, or has stopped complaining about it after a change. LOCKED items are never changed unless a newer Tom note names them.
- If RULES.md does not exist yet, building it is the FIRST job of the run, before any code change.
- Read ALL of RULES.md at the start of every run AND before every area you touch. Not a summary, not one notes file.
- After every change, add or update the lines it implemented, in the same commit.

## 2. Every rule gets a test, so it can't be forgotten
- Every LOCKED item and every implemented note gets an automated check in tools/locked/ (node or browser test). Examples: the top bar's position and tab order are identical on every page, the Command tabs are in the approved order, an approved card style hasn't changed.
- `npm run test:locked` runs them all. A merge with any locked test failing is not allowed. Fix the code, never the test, unless a newer Tom note changes the rule; then update the test and the RULES.md line together.

## 3. No more patch layers
- NEVER add a new appNN.js, roundNN.css or similar override file. Edit the code that owns the behavior.
- When you touch an area, fold its old override layers into the owning file and delete the dead ones. The goal is one owner per behavior: one top bar, one tab row, one side panel, one card style.

## 4. Before every merge
- Run `npm test` and `npm run test:locked`.
- Screenshot every area at 1440 and 390 and compare it to the previous live version. Any visual difference with no RULES.md line behind it gets reverted before merge.
- In the report, list what changed and which RULES.md line each change implements.

## 5. Never
- Never send email, sign in, type passwords, delete outside this repo, or touch the QuickBooks bank-feed window.
- Never mark something PASS on layout alone when the row is about data.

## 6. SCOPE LOCK (applies to every line below)
- Change ONLY what a numbered item names. Nothing else on the board may look, move, sort, read or count differently.
- Before coding, write SCOPE-43.md: item number > files and functions you will touch > exactly what will change on screen. A file not on that list may not change. If an item truly needs another file, add it with the reason first.
- No redesign, renaming, moved tabs, new patch files, dependency changes, refactors or "while I was in there" fixes. Structure is LOCKED.
- Found something else wrong? Don't fix it. List it under NOT ASKED FOR in the report.
- Before merge: compare v156 and the new build, every route at 1440 and 390. Any difference not tied to an item number gets reverted. Show that table in the report.
- Locked tests: never loosen one to pass. Change a test only where an item below replaces its rule, and mark the old RULES.md line superseded by 2026-12-21 R43.
- Add this whole SCOPE LOCK to AGENTS.md as section 6 so it covers every future round.
- Read only in QuickBooks and BuildOps. No emails sent, no sign-ins, no deletes. The repo is public: never put pay, commission or cash amounts in it, in RULES.md, SCOPE-43.md, test files or a shared folder, including the amounts in this prompt.

## 7. HELP FIRST (Tom, 12/24/26)
- When you don't already know how something works, look it up before you try things: this repo and RULES.md, then the tool's official docs, release notes, FAQ and official forum, then its built-in help or `--help`. Two failed tries means stop and look it up.
- Check what you find against the real code or page. Never paste customer names, prices, pay, bank or sign-in details into an outside help bot or forum.
- Put what you learned in the owning file or RULES.md so it is never looked up twice.
