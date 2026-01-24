# Client Contract Script 001 — “Vibe App Pilot” (Work Credits)

Status: Draft (agent-facing quest content)  
Category: client contract / vibework  
Purpose: introduce first “client-driven” vibe app build as a contract that pays Work Creds/XP in the background.

Related docs:
- `docs/vibe-work-integration.md`
- `docs/quest-script-vibework-onboarding-chain.md`

---

## Contract Thesis
The player’s first “real” build job should feel like:
- a client requesting something small but real
- a contract that produces tangible artifacts
- a lesson that planning + shipping earns creds

This contract is skippable in guided form for experts, but not skippable in outcome: the work ledger still needs ~25% contribution.

---

## Client
Client handle: `Yard Vendor` (anonymous; could later resolve to a named NPC).

Tone: transactional, practical, not “developer tutorial”.

---

## Deliverable
Build a tiny “vibe app”:
- “Inventory Counter” (minimal web app)
- Requirements:
  - shows a list of items
  - supports add/remove
  - stores state locally
  - has a README

This deliverable is intentionally boring so it can be completed quickly and teaches workflow rather than novelty.

---

## Work Orders Used (from task library)
Required:
- `work.fs.project_create`
- `work.git.init_repo`
- `work.plan.create_vibe_app_plan`
- `work.plan.first_task_prompt`

Optional:
- `work.git.connect_remote`

---

## In-World Contract Presentation (Mission Board)
Title: `CLIENT PILOT / VIBE APP`

Body (cold, minimal):
> DELIVERABLE: inventory counter  
> REQUIRED: plan + first ship  
> PAYMENT: posted on verification  
> NOTE: Provider choice allowed (Codex / Claude)

---

## Verification & Receipt
Verification is artifact-based:
- repo folder exists
- git initialized + at least one commit
- plan doc exists with required headings
- first planned task executed (diff exists)

Receipt text (shown in-world):
> WORK CREDIT POSTED  
> CONTRACT VERIFIED  
> PAYMENT RELEASED

---

## Expert Fast-Track
If the user already has a project:
- allow selecting an existing repo as the “deliverable”
- require only one proof task:
  - add a new plan section and execute its first task, OR
  - create a branch and implement a small planned change

---

## Rewards (accounting)
- Work Creds/XP: medium-large (this is the capstone of the onboarding work chain).
- Game Creds/XP: none (this contract is explicitly “work ledger”).

---

## Agent Build Checklist
- [ ] Add a Mission Board posting for the client contract.
- [ ] Add provider selection surface (Codex vs Claude) in Ops terminal.
- [ ] Add a work order checklist UI that can show verification status.
- [ ] Add receipt logging and background ledger updates.
- [ ] Ensure expert users can fast-track via proof tasks.

