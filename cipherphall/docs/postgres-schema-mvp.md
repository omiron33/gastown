# Postgres Schema (MVP) - Design

## Tables
- players
- player_progression
- quest_templates
- objective_templates
- reward_bundles
- quest_instances
- objective_instances
- repos
- city_entities
- world_snapshots
- agent_runs
- event_logs

## Key Fields (Summary)
### players
- id (uuid PK)
- handle (text)
- created_at (timestamptz)

### player_progression
- id (uuid PK)
- player_id (uuid FK)
- level (int)
- xp_total (int)
- creds (int)
- class_archetype (text)
- stats (jsonb)
- inventory (jsonb)
- deck (jsonb)
- skills_unlocked (jsonb)
- programs_unlocked (jsonb)
- faction_rep (jsonb)
- quest_flags (jsonb)
- auto_approve_unlocked (bool)

### quest_templates
- id (uuid PK)
- slug (text)
- title (text)
- archetype (text)
- category (text)
- narrative_beats (jsonb)
- reward_bundle_id (uuid FK)

### objective_templates
- id (uuid PK)
- quest_template_id (uuid FK)
- type (text)
- target_tags (jsonb)
- target_count (int)
- spawn_rules (jsonb)

### reward_bundles
- id (uuid PK)
- base_xp (int)
- base_creds (int)
- items (jsonb)
- programs (jsonb)
- deck_modules (jsonb)
- risk_multipliers (jsonb)

### quest_instances
- id (uuid PK)
- template_id (uuid FK)
- player_id (uuid FK)
- status (text)
- risk_tier (text)
- started_at (timestamptz)
- completed_at (timestamptz)
- outcome (text)
- reward_state (text)

### objective_instances
- id (uuid PK)
- quest_instance_id (uuid FK)
- template_id (uuid FK)
- status (text)
- progress_current (int)
- progress_required (int)

### repos
- id (uuid PK)
- path (text)
- name (text)
- last_scanned_at (timestamptz)

### world_snapshots
- id (uuid PK)
- created_at (timestamptz)
- scan_id (text)

### city_entities
- id (uuid PK)
- snapshot_id (uuid FK)
- repo_id (uuid FK, nullable)
- entity_type (text)
- transform (jsonb)
- district (text)

### agent_runs
- id (uuid PK)
- player_id (uuid FK)
- repo_id (uuid FK)
- status (text)
- started_at (timestamptz)
- completed_at (timestamptz)

### event_logs
- id (uuid PK)
- agent_run_id (uuid FK)
- type (text)
- payload (jsonb)
- created_at (timestamptz)

## Notes
- JSONB fields capture flexible game state without frequent migrations.
- Separate templates from instances to support repeatable quests.
- Snapshots are append-only, with pruning rules in docs/persistence-retention-rules.md.

