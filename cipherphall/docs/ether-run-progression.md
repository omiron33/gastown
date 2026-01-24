# Ether Run Progression: Breach Gates, Risk Modifiers, Rewards

## Purpose
Define Ether run progression rules for onboarding, including breach gates, risk tier effects, and reward scaling.

## Breach Gates
- Each run begins with a Breach Gate check.
- Gate difficulty is based on risk tier and quest prep quality.
- Gate resolution options:
  - Brute Force: higher Trace cost, always available.
  - Spoof: requires a program (Cloak/Spoof), lower Trace cost.
  - Key Bypass: requires a token/key from a quest reward, no Trace cost.

## Risk Modifiers
Risk tier affects Trace gain, loot quality, and XP/creds.

| Risk | Trace Gain | Loot Rarity | XP/Creds Multiplier |
| --- | --- | --- | --- |
| Low | -20% | Common | 1.0x |
| Medium | Baseline | Uncommon | 1.2x |
| High | +20% | Rare | 1.5x |

Additional modifiers:
- Failed prep quest: +1 Trace surge at Breach Gate.
- Perfect prep: -1 Trace surge after first ICE defeat.

## Run Tiers (MVP)
- Tier 1: Single gate, 1-2 ICE, short terminal hunt.
- Tier 2: Extra ICE node, optional loot node.
- Tier 3: Warden ICE on core node, larger data payload.

## Rewards
- Base rewards defined by quest template reward bundle.
- Ether run adds:
  - Data shards (sellable or key unlocks)
  - Programs/modules (low chance)
  - Creds/XP scaled by risk tier

## Failure & Exit
- Jack-out: partial rewards, increases corruption modifier.
- Trace lock: zero data reward, higher corruption, node cooldown.

