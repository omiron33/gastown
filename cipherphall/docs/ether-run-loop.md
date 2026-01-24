# Ether Run Loop & Quest Mapping

## Ether Run Loop Stages
1. **Briefing & Loadout**
   - Select target, confirm job tier, check required keys/tokens.
   - Equip Streetdeck modules + programs; allocate consumables.
   - Inputs: quest intel, creds, programs, keys.
   - Outputs: locked-in loadout, run modifiers (risk/reward).

2. **Jack-In & Handshake**
   - Establish link, negotiate access protocol, reveal entry node.
   - Failure: soft disconnect, no penalties unless trace was already primed.

3. **Breach Gate**
   - Initial ICE gate; choose brute force, spoof, or key bypass.
   - Success opens the arena graph; failure spikes Trace.

4. **ICE Arena Traverse**
   - Navigate nodes, defeat/bypass ICE, manage Trace meter.
   - Optional side nodes grant loot (keys, creds, intel).
   - Failure state: Trace lockdown -> forced jack-out.

5. **Sysadmin Login**
   - Use credentials (from quests) or crack hashes.
   - Success unlocks terminal actions and data partitions.

6. **Terminal Hunt**
   - Search mail/logs, pull keys, locate target payload.
   - Actions are timeboxed; each action can raise Trace.

7. **Extraction**
   - Execute data pull or artifact retrieval.
   - Triggers a final ICE response spike or timed escape.

8. **Jack-Out & Debrief**
   - Exit clean or emergency jack-out.
   - Apply rewards, update quest status, reset trace modifiers.

## Quest Mapping to Ether Stages
- **Clear (daemon nest)**
  - Rewards: arena intel, ICE layout hints, reduced Trace spike on Breach Gate.
  - Stage impact: reduces difficulty for stages 3–4.

- **Collect (data shard caches)**
  - Rewards: partial credentials, one-time tokens, mail fragments.
  - Stage impact: shortens Sysadmin Login or reduces Terminal Hunt actions (stage 5–6).

- **Retrieve (access token / hardware key)**
  - Rewards: hard bypass key or admin token.
  - Stage impact: skips Breach Gate check or unlocks higher-value Extraction targets (stage 3 or 7).

## Run Modifiers by Quest Outcomes
- **Perfect completion**: +1 optional loot node, -1 Trace surge on first ICE defeat.
- **Partial completion**: standard loop, no bonuses.
- **Failed prep quest**: +1 Trace surge at Breach Gate, added Warden ICE in stage 4.

## Rewards & Failure Rules
- **Success**: quest completion, creds/xp, data items, unlock next run tier.
- **Soft failure**: emergency jack-out; partial rewards, increased district corruption.
- **Hard failure**: Trace lockdown; lose consumable used, no data reward.
