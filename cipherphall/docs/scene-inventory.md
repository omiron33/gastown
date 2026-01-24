# Questline Scene Inventory

## Source
Derived from `assets/quests/**` location_tags and objective targets.

## Scene List
| Scene ID | Type | Tags | Size (W x D x H) | Notes |
| --- | --- | --- | --- | --- |
| hub | exterior | Hub, Latchpoint, MissionBoard | 36 x 36 x 8 | Existing Hub_Exterior scene |
| clinic_interior | interior | Clinic | 10 x 7.8 x 3 | Lira + counter |
| vendor_interior | interior | Vendor | 10 x 7.8 x 2.8 | Vendor stall |
| ops_interior | interior | Ops | 12 x 9.8 x 3 | Ops briefing |
| district_exterior | exterior | District | 30 x 30 x 6 | Street + gate hubs |
| district_gate | exterior | DistrictGate | 12 x 10 x 4 | Checkpoint portal |
| yard_outskirts | exterior | YardOutskirts | 24 x 18 x 5 | Scrapyard edges |
| relay_spire | exterior | RelaySpire | 20 x 20 x 6 | Spire base |
| relay_site | interior | RelaySite | 10 x 8 x 3 | Power relay interior |
| shard_caches | exterior | ShardCaches | 18 x 14 x 5 | Cache field |
| courier_cache | exterior | CourierCache | 14 x 10 x 4 | Dead drop |
| safehouse_interior | interior | Safehouse | 10 x 8 x 3 | Crew hideout |
| corridor | interior | Corridor | 8 x 12 x 3 | Transition hall |
| ether_seam | ether | Ether, Seam | 14 x 14 x 6 | Neon seam |
| ether_vault | ether | Ether, Vault | 12 x 12 x 6 | Vault chamber |
| ether_icewall | ether | Ether, IceWall | 16 x 10 x 6 | Icewall breach |
| ether_backdoor | ether | Ether, Backdoor | 10 x 10 x 6 | Backdoor node |
| corp_telemetry | ether | Ether, CorpTelemetry | 12 x 10 x 5 | Telemetry ward |
| exfil_zone | exterior | Exfil | 16 x 12 x 5 | Extraction pad |

## Scene Type Definitions
- **exterior:** Ground plane + skyline blocks, sparse props, open bounds.
- **interior:** Enclosed walls + ceiling, door gap on south side, prop anchors.
- **ether:** Dark void + neon planes/pillars, emissive accents, abstract geometry.

## Portal Conventions
- Entry spawn: near south door (`z = -(depth/2 - 0.8)`).
- Exit portal: south edge (`z = -(depth/2 - 0.4)`).
- Hub portals: ring layout at radius 15 with tooltip labels.
