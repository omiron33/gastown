# Client Contract Script 002 — “Link the Remote” (Work Credits, Optional Advanced)

Status: Draft (agent-facing quest content)  
Category: client contract / vibework (advanced)  
Purpose: teach “publish the artifact” without making GitHub mandatory.

Related docs:
- `docs/vibe-work-integration.md`
- `docs/quest-script-vibework-onboarding-chain.md`
- `docs/quest-script-vibework-client-contract-001.md`

---

## Contract Thesis
Publishing is part of the craft, but accounts and credentials should never be a baseline requirement.

This contract is:
- optional (bonus Work PU),
- a clean “expert proof” task,
- and a bridge to later narrative beats (clients paying more for work they can find).

---

## Client
Client handle: `Courier API` (a non-person system actor).

Tone: dry machine language, transactional.

---

## Deliverable
Link your project to a remote and push history somewhere that can be retrieved.

Two valid completion routes:
1) **Offline-safe (recommended default):** create a local bare repo and push to it.
2) **Online (optional):** create a GitHub repo and push to `origin`.

---

## Work Orders Used (task library)
- `work.git.connect_remote` (advanced)

---

## In-World Contract Presentation (Mission Board)
Title: `COURIER / MIRROR REQUIRED`

Body:
> DELIVERABLE: remote mirror  
> ACCEPTED: local mirror OR public mirror  
> PAYMENT: bonus on verification  
> WARNING: no secrets required

---

## Real-World Actions (two-path spec)
### Path A — Offline-safe “local mirror”
Goal: demonstrate remote workflow without any accounts.

Suggested steps:
- create a bare repo somewhere (example path): `~/code/<app-name>-remote.git`
- add it as `origin`
- push your main branch

Verification (agent-side):
- `git remote -v` shows `origin`
- `git ls-remote origin` succeeds

### Path B — GitHub “online mirror” (optional)
Goal: demonstrate public workflow for users who want it.

Suggested steps:
- create repo on GitHub (user choice: manual or CLI)
- add as `origin`
- push main

Verification (agent-side):
- `git remote -v` shows origin with a URL
- optional proof: user pastes repo URL into the contract receipt

Safety:
- never require tokens or API keys in-game
- user can complete path A and still earn the bonus

---

## Rewards (accounting)
- Work PU: +5 bonus (does not change Gate A requirement)
- Game PU: none

Receipt text:
> MIRROR CONFIRMED  
> WORK CREDIT POSTED

---

## Agent Build Checklist
- [ ] Add Mission Board posting for Contract 002 (flagged optional/advanced).
- [ ] Add verification for both “local mirror” and “online mirror”.
- [ ] Ensure no secrets are requested or stored by the game.
