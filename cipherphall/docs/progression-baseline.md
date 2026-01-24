# Progression Baseline

## Starting Profile
- Level: 1
- XP: 0
- Creds: 100
- Stats:
  - Perception: 1
  - Control: 1
  - Flow: 1
  - Nerve: 1
  - Reputation: 0

Notes:
- Stats unlock new verbs or options; avoid raw numeric scaling.
- Class specialization unlocks at the end of the Retrieve quest (Q003), presented in-Ether (NULL), not gated by Streetdeck.

## XP/Level Curve
Early curve targets a fast Level 2 and steady early unlocks.

| Level | Total XP Needed | Delta XP |
| --- | --- | --- |
| 1 | 0 | 0 |
| 2 | 100 | 100 |
| 3 | 250 | 150 |
| 4 | 450 | 200 |
| 5 | 700 | 250 |
| 6 | 1000 | 300 |

Rule of thumb: Increase the delta by +50 XP each level for the early game.

## Creds Economy (Onboarding)
Goal: Streetdeck purchase within the first onboarding chain.

- Streetdeck price: 500 creds (baseline gate).
- Starting creds: 100.
- Onboarding payouts:
  - Quest 1 (Clear): +150 creds
  - Quest 2 (Collect): +200 creds
  - Quest 3 (Retrieve): +250 creds

Total after onboarding chain: 700 creds (500 for Streetdeck, 200 buffer).

## Streetdeck Price Gating
- Gate condition: Streetdeck owned (permission to run is granted by Q003, but hardware gates execution).
- Effect: Unlocks the ability to execute agent runs + deck module slots/program equipping.
- Fail-safe: If player dips below 500 creds, offer a short side payout in the hub.
