# Quest Chain Script — Vibe Work Onboarding (Work Credits 25%)

Status: Draft (agent-facing quest content)  
Category: tutorial / onboarding-extension  
Purpose: introduce new vibe coders to real workflows while keeping game progression 75/25.

Related docs:
- `docs/vibe-work-integration.md`
- `docs/questline-master-outline.md`

---

## Chain Thesis
The city rewards motion, but it also rewards builders. Contracts don’t just pay for fights — they pay for artifacts.

This chain runs in parallel with onboarding and early Act 2:
- It never blocks moment-to-moment play.
- It accounts for the **25% Work Creds/XP** requirement.

---

## Trigger + Placement
Trigger this chain when:
- the player reaches the Mission Board for the first time, or
- immediately after onboarding Q003 (class selection), as “your first paid build”.

Delivery surface:
- Mission Board: receives the contract.
- Ops terminal: choose provider (Codex or Claude) and see the work order.

---

## Work Orders (quest steps)
Each work order has:
- narrative reason
- real-world task
- verification criteria
- reward receipt (Work Creds/XP posted)

### Work Order 1 — `work.fs.project_create`
**In-world title:** “Client Workspace”

Client message (cold, short):
> Deliverable required. Create a workspace. Name it. Keep it clean.

Real-world action:
- Create a folder for a new vibe app project.

Verification (agent-side):
- Directory exists and contains at least one file.

Reward:
- Work Creds/XP posted: **4 Work PU** (small).

### Work Order 2 — `work.git.init_repo`
**In-world title:** “Version the Artifact”

Client message:
> If it can’t be reverted, it can’t be trusted.

Real-world action:
- `git init`, add `.gitignore`, initial commit.

Verification:
- `.git/` exists, `git log -1` succeeds.

Reward:
- Work Creds/XP posted: **6 Work PU** (small).

### Work Order 3 — `work.plan.create_vibe_app_plan`
**In-world title:** “Write the Contract”

Client message:
> A plan is a weapon. Use it.

Real-world action:
- Create a plan for the vibe app (Outcomes/Scope/Steps).

Verification:
- Plan file exists and has required headings.

Reward:
- Work Creds/XP posted: **7 Work PU** (medium).

### Work Order 4 — `work.plan.first_task_prompt`
**In-world title:** “First Move”

Client message:
> Don’t plan forever. Execute.

Real-world action:
- Complete the first task from the plan (create an artifact).

Verification:
- New/changed files consistent with task 1 (agent judgement).

Reward:
- Work Creds/XP posted: **8 Work PU** (medium).

### Work Order 5 — `work.git.connect_remote` (optional / expert)
**In-world title:** “Publish”

Client message:
> Make it real. Put it somewhere it can be found.

Real-world action:
- Create remote repo and push.

Verification:
- `origin` exists; push succeeded.

Reward:
- Work Creds/XP posted: **+5 Work PU bonus** (does not change gate requirements).

---

## Expert Skip Path
If a user already has:
- a repo with commits
- a plan doc
- proof of executing the first task

Then:
- auto-complete Work Orders 1–4
- require only a single “proof work order”:
  - create a new branch and implement a small planned change OR
  - add a new plan section and execute its first task

---

## Rewards + Accounting
This chain should be tuned so Work Orders 1–4 sum to **25 Work PU**, i.e. the full Work ledger requirement for the first major gate (“Gate A” in `docs/vibe-work-integration.md`).

Implementation agents should ensure:
- progression gates check both ledgers (Game 75% + Work 25%).
- experts can satisfy the work requirement quickly via proof task(s), not via repetitive walkthrough steps.

## Agent Build Checklist (chain-level)
- [ ] Add Mission Board contract posting for “Work Ledger: Onboarding”.
- [ ] Add Ops Terminal provider selector (Codex vs Claude).
- [ ] Add receipt log surface (“WORK CREDIT POSTED”) and a silent ledger increment.
- [ ] Add basic artifact verification hooks (directory exists, git repo exists, plan headings exist, commit exists).
