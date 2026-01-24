# Vibe Work Integration (Narrative + Progression Spec)

Status: Draft (agent-facing design)  
Audience: implementation agents and content authors  

## Goal
Onboard new vibe coders by blending game quests with real-world “vibe work” tasks:
- **75%** of creds/XP needed to progress: earned via scripted in-game interactions.
- **25%**: earned via completing real-world tasks in a Codex or Claude session (user chooses).

This is not intended to feel like a homework assignment. It should feel like a contract job that happens to create real artifacts.

---

## Definition: “Vibe Work”
Vibe work is real, verifiable work that is commonly part of coding practice:
- making a project folder
- initializing a repo (`git init`)
- writing a minimal README / plan
- creating tasks/checklists
- running the first task (a first prompt/run)
- optionally creating a remote repo and pushing

The user’s real artifacts can live in:
- a sandbox “training” folder, or
- the user’s own workspace directory, or
- an existing repo they care about (expert path)

---

## Core Design Principle: Diegetic Delivery
All prompts and rewards are delivered in-world:
- “Mission Board” posts a contract.
- “Ops Terminal” is where you choose your provider (Codex or Claude).
- “Receipts” show up as contract completion messages.

No “go open an AI chat and do chores” tone.

---

## Provider Choice: Codex vs Claude
The player can complete vibe work tasks with either provider:
- **Codex** session: terminal-driven, repo edits, commands, patches.
- **Claude** session: chat-driven, can produce a plan and guide edits; user copies results into their repo.

The game should treat both as valid. The only requirement is that tasks produce **verifiable artifacts**.

### Minimal provider contract (conceptual)
Each vibe work task should specify:
- `allowed_providers`: `["codex","claude"]`
- `outputs`: list of artifacts
- `verification`: how to detect completion
- `proof`: what evidence is recorded as “receipt”

---

## Progression Accounting: 75/25 Split
### Why split?
New vibe coders need practice in real workflows, but the game must remain fun and not become a tutorial app.

### Model
Maintain two parallel ledgers:
- **Game Creds/XP** (75%): earned from scripted gameplay.
- **Work Creds/XP** (25%): earned from verified vibe work tasks.

Important: these “Creds/XP” are **progression accounting units** (a ledger), not necessarily the same thing as spendable in-world currency. This prevents design issues like:
- forcing the player to do work tasks to afford a vendor item, and
- making the economy feel like homework.

Progress gates require *both*:
- e.g., to unlock a major progression gate, require:
  - `game_progress >= 75%` AND
  - `work_progress >= 25%`

This prevents “skip everything” while still letting experts skip *guided* content via a single proof task (see below).

### Reward delivery
Work rewards should be granted in the background:
- The player completes a work task.
- The Mission Board updates the account ledger.
- The player sees a small receipt “WORK CREDIT POSTED”.

---

## Gate Placement (recommended defaults)
The 75/25 requirement should be enforced at *progression gates* (not every moment).

Recommended early gates:
1) **Gate A — “Agent License Active”** (end of onboarding / early Act 2)
   - Narrative: Ops acknowledges you as a “builder” not just a runner.
   - Practical: allows deeper Mission Board contract tiers and/or agent-run unlocks.
2) **Gate B — “Streetdeck Tier 1”** (first meaningful deck upgrade)
   - Narrative: you can’t carry high-grade programs without proof of work.
   - Practical: unlocks deck slots / modules / class-specialized programs.

Hard rule:
- The player can keep exploring and taking low-tier jobs without Work Creds.
- The player cannot push into “deep runs” (midgame clusters) without meeting the Work ledger threshold.

---

## Reward Math (simple, agent-friendly)
To keep this implementable, represent progress as **Progress Units** (PU) behind the scenes.

### Example: Gate A target
Require:
- total PU: 100
- game PU: 75
- work PU: 25

Suggested work order payouts (sums to 25 work PU):
- Work Order 1 (`work.fs.project_create`): 4 PU
- Work Order 2 (`work.git.init_repo`): 6 PU
- Work Order 3 (`work.plan.create_vibe_app_plan`): 7 PU
- Work Order 4 (`work.plan.first_task_prompt`): 8 PU
- Work Order 5 (`work.git.connect_remote`, optional): +5 PU bonus (does not change gate requirement)

Notes:
- Keep Gate A reachable without GitHub or accounts.
- Gate B can add additional optional work orders for experts (branch/merge, CI, etc.).

---

## Preventing Double-Counting (receipt fingerprinting)
Because users may reuse existing repos, Work Creds should be tied to a receipt that includes a fingerprint.

Recommended receipt structure (conceptual):
- `task_id`
- `provider` (`codex` or `claude`)
- `artifact_fingerprint` (examples: repo root path + current HEAD commit SHA; plan file hash; or a content digest)
- `timestamp`

Grant Work Creds if:
- the task is new for this profile, OR
- the fingerprint indicates new work since last completion (e.g., new plan section + new commit).

This keeps the system honest without requiring secrets.

---

## Later-Game Work Orders (optional expansion)
To keep the 25% model viable beyond onboarding, add optional client contracts later:
- `work.git.branch_and_merge` (proof task for expert skip)
- `work.quality.run_build` (run `pnpm build` or equivalent, local-only)
- `work.docs.write_readme` (document a module; “client demands receipts”)

These should remain optional for story flow, but useful for:
- expert fast-track,
- replayable “daily contracts”, or
- additional Work Cred sources if a player ignored onboarding work orders.

---

## Task Library (Canonical)
These are the baseline tasks. Each task is a narrative contract + a real action.

### Task `work.fs.project_create`
**Narrative:** “Client needs a workspace.”  
**Action:** Create a folder for a new vibe app project.  
**Outputs:** directory exists (e.g., `~/code/<app-name>` or chosen path).  
**Verification:** directory exists + contains at least one file.

### Task `work.git.init_repo`
**Narrative:** “Put it under version control.”  
**Action:** `git init`, create initial `.gitignore`, first commit.  
**Outputs:** `.git/` present, `.gitignore`, commit exists.  
**Verification:** `git rev-parse --is-inside-work-tree` and `git log -1` succeeds.

### Task `work.plan.create_vibe_app_plan`
**Narrative:** “Write the spec like you mean it.”  
**Action:** Create a plan document for the vibe app.  
**Outputs:** `plans/<app>-plan.md` (or a standard `PLAN.md`).  
**Verification:** file exists and contains required headings (Outcomes, Scope, Steps).

### Task `work.plan.first_task_prompt`
**Narrative:** “Don’t plan forever. Execute the first move.”  
**Action:** Take the first plan step and implement it (or scaffold it).  
**Outputs:** at least one tangible artifact created by that step.  
**Verification:** file diff indicates changes consistent with step 1.

### Task `work.git.connect_remote` (optional, advanced)
**Narrative:** “Make it real. Publish it.”  
**Action:** Create remote repo (GitHub) and set `origin`, push main.  
**Outputs:** `origin` remote exists, push succeeded.  
**Verification:** `git remote -v` shows origin; optional proof via URL.
**Note:** Must be optional; never require credentials for baseline progression.

---

## Expert Skip / Fast-Track Rules
Experts should be able to skip walkthrough beats but not skip the 25% requirement entirely.

### Rule: proof-based completion
If the user provides a repo that already has:
- git initialized + commits
- a plan file following the template
- a completed first task

Then mark all “walkthrough tasks” complete and only require:
- one “proof task” that demonstrates the flow in their own repo (e.g., add a feature branch + PR or run a first task from a new plan section).

### Rule: provider freedom
Experts can do the proof task using Codex or Claude, but outputs must be verifiable.

---

## Narrative Wrapper: Client Contracts
To keep vibe work fun, present it as:
- a client asking for a small build (“vibe app”)
- the Mission Board offering premium + module synergy
- the player learning “contracts are real work” and “work earns creds”

Suggested client archetypes:
- Yard vendor wants an inventory tracker app.
- Ops tech wants a log parser app.
- Fixer contact wants a “rumor board” microapp.

---

## Safety & UX
- Always offer a “training mode” path:
  - local-only repo, no GitHub required.
- Never force destructive commands.
- Provide rollback guidance:
  - “If you got lost, re-run the work order from step 1.”
- Keep receipts diegetic and short.
