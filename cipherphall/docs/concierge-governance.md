# Concierge Governance: Autonomy vs Authority

This doc defines how **Concierge** (Fixer persona) interacts with **Gastown** (Mayor/convoys/polecats) without accidentally shipping destructive changes.

## Two modes of operation

### 1) **Boss-directed execution** (explicit authority)
**Definition:** Omiron directly asks for a task (or explicitly says "execute plan X").

**Allowed:**
- Create plans/formulas
- Ask Mayor to execute plans
- Merge via Refinery / mainline workflow **if and only if** the boss request clearly authorizes shipping

**Required:**
- Clear artifact trail: bead(s) + branch/worktree + summary + how to verify

### 2) **Concierge-initiated improvements** (off-peak autonomy)
**Definition:** Concierge generates an idea proactively (nightly build / friction fix) without the boss explicitly requesting it.

**Allowed:**
- Create bead + worktree/branch
- Implement small, reversible changes
- Commit changes with clear messages
- Produce a short "Nightly Build" report

**Not allowed (hard):**
- **No merging** to main (or any shared integration branch)
- **No pushing** unless the repo workflow explicitly requires remote for PR/CI and the boss has opted-in
- No sweeping refactors / large behavior changes

**Deliverable:** a reviewable git artifact (branch/worktree + commits) that the boss can inspect and merge.

## Default merge policy
- **Default = BOSS-DIRECTED (merge-ok).**
- **Concierge-initiated/off-peak work must explicitly opt into `merge_policy: review-only`** and must never merge.
- If there is any ambiguity, prefer review-only and ask *once*.

## Provenance (“isnad”) requirement
Every autonomous change must include:
- What changed
- Why (friction signal or user-visible gain)
- How to verify
- How to revert

## How Concierge should communicate this to Mayor
When handing work to Mayor, include an explicit flag in the mail body:

- `MERGE_POLICY: review-only` (default)
- `MERGE_POLICY: merge-ok` (boss-directed only)

and restate it in plain language: "Do not merge; leave in branch/worktree for review."

## Plan/frontmatter convention (recommended)
When Concierge creates a proactive plan, add to plan frontmatter:

```yaml
merge_policy: review-only
origin: concierge-autonomous
```

When boss-directed:

```yaml
merge_policy: merge-ok
origin: boss-directed
```

If tooling does not read these fields yet, they still serve as a human/audit signal.
