# Client Contract Script 003 — “Fork the Thread” (Work Credits, Expert Proof)

Status: Draft (agent-facing quest content)  
Category: client contract / vibework (expert fast-track)  
Purpose: provide a single “proof task” that expert users can complete to satisfy the Work ledger requirement quickly.

Related docs:
- `docs/vibe-work-integration.md`
- `docs/quest-script-vibework-onboarding-chain.md`
- `docs/quest-script-vibework-client-contract-001.md`

---

## Contract Thesis
The fastest way to prove “you can do vibe coding” isn’t repeating beginner steps.
It’s showing you can:
- plan a change,
- isolate it on a branch,
- ship it cleanly,
- and leave a receipt.

This contract is the canonical **expert skip** proof task.

---

## Client
Client handle: `NULL` (diegetic twist: the Ether itself is paying you to build).

Tone: imperative, clipped, “spell-protocol” language.

---

## Deliverable
In an existing repo of the user’s choice:
1) Create a new plan section (or a mini plan file).
2) Create a feature branch.
3) Implement the smallest planned change.
4) Merge it back to main.

Optional online variant:
- open a PR on GitHub instead of a local merge (never required).

---

## Work Orders Used (task library)
Recommended mapping:
- `work.git.branch_and_merge` (proof task)

If the task library stays minimal, treat it as a variant of:
- `work.plan.first_task_prompt` + verification requires “branch + merge evidence”.

---

## In-World Contract Presentation (Mission Board)
Title: `PROOF OF HAND / BRANCH REQUIRED`

Body:
> CREATE A FORK  
> MAKE A CHANGE  
> RETURN IT CLEAN  
> PAYMENT ON MERGE

---

## Verification & Evidence (artifact-based)
Accept any of the following as proof:
- local merge evidence:
  - a branch existed and was merged (commit graph shows merge or fast-forward with branch name in log)
- PR evidence:
  - PR number + merge commit

Minimal agent-side checks:
- repo is a git repo
- a new branch exists or existed
- at least one commit references the planned change
- main branch contains the change

Receipt text:
> THREAD RETURNED  
> WORK CREDIT POSTED

---

## Rewards (accounting)
Two options (implementation choice):
1) **Satisfy Gate A immediately** (recommended for expert skip):
   - grant enough Work PU to bring the user to the Gate A threshold (capped at requirement)
2) **Fixed payout**:
   - Work PU: 25 (equivalent to Work Orders 1–4 combined)

Notes:
- This is intentionally “one and done” for experts.
- Do not let it inflate beyond the Work ledger cap for the current gate.

---

## Agent Build Checklist
- [ ] Add Mission Board posting for Contract 003 (flag as “Expert proof”).
- [ ] Add verification mode: local-only merge accepted; PR optional.
- [ ] Cap payouts to current gate requirement to prevent farming.
