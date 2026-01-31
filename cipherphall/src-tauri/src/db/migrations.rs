use crate::Result;
use crate::db::connection;

const MIGRATION_SQL_0001: &str = r#"
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY,
  handle TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS player_progression (
  id UUID PRIMARY KEY,
  player_id UUID REFERENCES players(id),
  level INT NOT NULL,
  xp_total INT NOT NULL,
  creds INT NOT NULL,
  class_archetype TEXT NOT NULL,
  stats JSONB NOT NULL,
  deck JSONB NOT NULL,
  inventory JSONB NOT NULL,
  skills JSONB NOT NULL,
  loadout JSONB NOT NULL,
  quest_flags JSONB NOT NULL,
  auto_approve_unlocked BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reward_bundles (
  id UUID PRIMARY KEY,
  base_xp INT NOT NULL,
  base_creds INT NOT NULL,
  items JSONB NOT NULL,
  programs JSONB NOT NULL,
  deck_modules JSONB NOT NULL,
  risk_multipliers JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS quest_templates (
  id UUID PRIMARY KEY,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  archetype TEXT,
  category TEXT,
  narrative_beats JSONB,
  reward_bundle_id UUID REFERENCES reward_bundles(id)
);

CREATE TABLE IF NOT EXISTS objective_templates (
  id UUID PRIMARY KEY,
  quest_template_id UUID REFERENCES quest_templates(id),
  type TEXT NOT NULL,
  target_tags JSONB,
  target_count INT NOT NULL,
  spawn_rules JSONB
);

CREATE TABLE IF NOT EXISTS quest_instances (
  id UUID PRIMARY KEY,
  template_id UUID REFERENCES quest_templates(id),
  player_id UUID REFERENCES players(id),
  status TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  reward_state TEXT NOT NULL,
  outcome TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  location_id TEXT,
  npc_giver_id TEXT
);

CREATE TABLE IF NOT EXISTS objective_instances (
  id UUID PRIMARY KEY,
  quest_instance_id UUID REFERENCES quest_instances(id),
  template_id UUID,
  status TEXT NOT NULL,
  progress_current INT NOT NULL,
  progress_required INT NOT NULL
);

CREATE TABLE IF NOT EXISTS repos (
  id UUID PRIMARY KEY,
  path TEXT NOT NULL,
  name TEXT NOT NULL,
  last_scanned_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS world_snapshots (
  id UUID PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  scan_id TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS city_entities (
  id UUID PRIMARY KEY,
  snapshot_id UUID REFERENCES world_snapshots(id),
  repo_id UUID,
  entity_type TEXT NOT NULL,
  transform JSONB NOT NULL,
  district TEXT NOT NULL,
  state JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_runs (
  id UUID PRIMARY KEY,
  player_id UUID REFERENCES players(id),
  repo_id UUID,
  status TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS event_logs (
  id UUID PRIMARY KEY,
  agent_run_id UUID REFERENCES agent_runs(id),
  type TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
"#;

const MIGRATION_SQL_0002: &str = r#"
ALTER TABLE player_progression
  ADD COLUMN IF NOT EXISTS inventory JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS loadout JSONB NOT NULL DEFAULT '{"deckId": null, "equippedItems": [], "equippedSkills": []}'::jsonb;
"#;

const MIGRATION_SQL_0003: &str = r#"
CREATE TABLE IF NOT EXISTS image_runs (
  id TEXT PRIMARY KEY,
  prompt TEXT NOT NULL,
  display_prompt TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  asset_id TEXT,
  asset_category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  image_model TEXT NOT NULL,
  image_approved BOOLEAN NOT NULL DEFAULT false,
  image_request_id TEXT,
  revised_prompt TEXT,
  image_base64 TEXT,
  image_path TEXT,
  metadata_path TEXT,
  image_candidates JSONB,
  selected_candidate_index INT,
  mesh_status TEXT,
  mesh_backend TEXT,
  mesh_path TEXT,
  mesh_metadata_path TEXT,
  mesh_job_path TEXT,
  source_image_paths JSONB,
  source_image_dir TEXT,
  mesh_error TEXT,
  multiview_base64 TEXT,
  multiview_path TEXT,
  multiview_metadata_path TEXT,
  multiview_request_id TEXT,
  multiview_error TEXT,
  multiview_images JSONB,
  mesh_approved BOOLEAN NOT NULL DEFAULT false,
  mesh_history JSONB,
  active_mesh_index INT,
  settings JSONB NOT NULL,
  error TEXT,
  manifest_integration JSONB,
  manifest_integrated BOOLEAN NOT NULL DEFAULT false,
  image_cost JSONB,
  mesh_cost JSONB,
  cost_summary JSONB
);

CREATE INDEX IF NOT EXISTS idx_image_runs_status ON image_runs(status);
CREATE INDEX IF NOT EXISTS idx_image_runs_asset_id ON image_runs(asset_id);
CREATE INDEX IF NOT EXISTS idx_image_runs_created_at ON image_runs(created_at DESC);
"#;

const MIGRATION_SQL_0004: &str = r#"
-- Gear System Migration
-- Equipment slots, inventory, and gear templates

-- Gear item templates (shared definitions)
CREATE TABLE IF NOT EXISTS gear_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  flavor_text TEXT,
  slot TEXT NOT NULL CHECK (slot IN (
    'head', 'shoulders', 'chest', 'hands', 'waist',
    'legs', 'feet', 'back', 'mainHand', 'offHand'
  )),
  rarity TEXT NOT NULL DEFAULT 'common' CHECK (rarity IN (
    'common', 'uncommon', 'rare', 'epic', 'legendary'
  )),
  required_level INT NOT NULL DEFAULT 1 CHECK (required_level >= 1),
  required_class TEXT[],
  stats JSONB NOT NULL DEFAULT '{}',
  mesh_id TEXT,
  icon_path TEXT,
  attach_point TEXT,
  attach_offset JSONB,
  attach_scale FLOAT DEFAULT 1.0,
  set_id UUID,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gear_templates_slot ON gear_templates(slot);
CREATE INDEX IF NOT EXISTS idx_gear_templates_rarity ON gear_templates(rarity);
CREATE INDEX IF NOT EXISTS idx_gear_templates_level ON gear_templates(required_level);
CREATE INDEX IF NOT EXISTS idx_gear_templates_slug ON gear_templates(slug);

-- Player's owned gear instances
CREATE TABLE IF NOT EXISTS player_gear_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES gear_templates(id),
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  inventory_slot INT,
  CONSTRAINT unique_player_item UNIQUE(player_id, id)
);

CREATE INDEX IF NOT EXISTS idx_player_gear_inventory_player ON player_gear_inventory(player_id);
CREATE INDEX IF NOT EXISTS idx_player_gear_inventory_template ON player_gear_inventory(template_id);

-- Currently equipped gear (one item per slot per player)
CREATE TABLE IF NOT EXISTS player_equipped_gear (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN (
    'head', 'shoulders', 'chest', 'hands', 'waist',
    'legs', 'feet', 'back', 'mainHand', 'offHand'
  )),
  item_id UUID NOT NULL REFERENCES player_gear_inventory(id) ON DELETE CASCADE,
  equipped_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(player_id, slot)
);

CREATE INDEX IF NOT EXISTS idx_player_equipped_gear_item ON player_equipped_gear(item_id);

-- Gear sets for set bonuses (future expansion)
CREATE TABLE IF NOT EXISTS gear_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  bonuses JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger: When equipping, clear inventory_slot
CREATE OR REPLACE FUNCTION check_gear_not_double_assigned()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_TABLE_NAME = 'player_equipped_gear' AND TG_OP = 'INSERT' THEN
    UPDATE player_gear_inventory
    SET inventory_slot = NULL
    WHERE id = NEW.item_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_equip_clears_inventory ON player_equipped_gear;
CREATE TRIGGER trg_equip_clears_inventory
AFTER INSERT ON player_equipped_gear
FOR EACH ROW EXECUTE FUNCTION check_gear_not_double_assigned();
"#;

const MIGRATION_SQL_0005: &str = r#"
-- Asset Pipeline State Migration
-- Moves pipeline state from localStorage to database for reliable sync

-- Main pipeline state (singleton row for budget, theme, etc.)
CREATE TABLE IF NOT EXISTS pipeline_state (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  version TEXT NOT NULL DEFAULT '1.0.0',
  last_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  active_theme_id TEXT NOT NULL DEFAULT 'cipherphall',
  budget JSONB NOT NULL DEFAULT '{
    "totalBudget": 10000,
    "creditsUsed": 0,
    "creditsRemaining": 10000,
    "meshesGenerated": 0,
    "meshesFailed": 0,
    "alertLevel": "ok",
    "history": []
  }'::jsonb
);

-- Individual asset states
CREATE TABLE IF NOT EXISTS asset_pipeline_state (
  asset_id TEXT PRIMARY KEY,
  theme_id TEXT NOT NULL DEFAULT 'cipherphall',
  status TEXT NOT NULL DEFAULT 'catalog',

  -- Image generation
  image_run_id TEXT,
  image_status TEXT,
  image_path TEXT,
  image_approved_at TIMESTAMPTZ,

  -- Mesh generation
  mesh_backend TEXT,
  mesh_status TEXT,
  mesh_path TEXT,
  mesh_approved_at TIMESTAMPTZ,

  -- Manifest integration
  manifest_entry_id TEXT,
  integrated_at TIMESTAMPTZ,

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  history JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_asset_pipeline_status ON asset_pipeline_state(status);
CREATE INDEX IF NOT EXISTS idx_asset_pipeline_theme ON asset_pipeline_state(theme_id);
CREATE INDEX IF NOT EXISTS idx_asset_pipeline_updated ON asset_pipeline_state(updated_at DESC);

-- Insert default pipeline state
INSERT INTO pipeline_state (id) VALUES (1) ON CONFLICT DO NOTHING;
"#;

const MIGRATION_SQL_0006: &str = r#"
-- Add tripo_task_id column to track Tripo API tasks for recovery
ALTER TABLE image_runs ADD COLUMN IF NOT EXISTS tripo_task_id TEXT;
"#;

const MIGRATION_SQL_0007: &str = r#"
-- Quest Forge AI Suggestions
-- Stores AI-generated suggestions for quest graph relationships and content

CREATE TABLE IF NOT EXISTS forge_suggestions (
  id TEXT PRIMARY KEY,
  suggestion_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  confidence FLOAT NOT NULL DEFAULT 0.5,
  reasoning TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_model TEXT NOT NULL,
  prompt TEXT NOT NULL,
  source_node_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_forge_suggestions_status ON forge_suggestions(status);
CREATE INDEX IF NOT EXISTS idx_forge_suggestions_type ON forge_suggestions(suggestion_type);
CREATE INDEX IF NOT EXISTS idx_forge_suggestions_source ON forge_suggestions(source_node_id);
CREATE INDEX IF NOT EXISTS idx_forge_suggestions_created ON forge_suggestions(created_at DESC);
"#;

const MIGRATION_SQL_0008: &str = r#"
-- Deck Images Storage
-- Generated cyberdeck frame artwork for the 9 deck variants
-- Supports archive/recall functionality instead of permanent deletion

CREATE TABLE IF NOT EXISTS deck_images (
  id TEXT PRIMARY KEY,
  variant TEXT NOT NULL,
  image_base64 TEXT NOT NULL,
  locked BOOLEAN NOT NULL DEFAULT false,
  archived BOOLEAN NOT NULL DEFAULT false,
  prompt TEXT,
  settings JSONB,
  cost FLOAT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_deck_images_variant ON deck_images(variant);
CREATE INDEX IF NOT EXISTS idx_deck_images_archived ON deck_images(archived);
CREATE INDEX IF NOT EXISTS idx_deck_images_locked ON deck_images(locked);
CREATE INDEX IF NOT EXISTS idx_deck_images_created ON deck_images(created_at DESC);
"#;

const MIGRATION_SQL_0009: &str = r#"
-- Standee Prompt History
-- Stores generated prompts from Codex orchestration for standee image generation
-- Enables prompt recall, editing, and regeneration workflows

CREATE TABLE IF NOT EXISTS standee_prompts (
  id TEXT PRIMARY KEY,
  character_id TEXT NOT NULL,
  character_name TEXT NOT NULL,
  prompt TEXT NOT NULL,
  was_edited BOOLEAN NOT NULL DEFAULT false,
  image_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_standee_prompts_character ON standee_prompts(character_id);
CREATE INDEX IF NOT EXISTS idx_standee_prompts_created ON standee_prompts(created_at DESC);
"#;

const MIGRATION_SQL_0010: &str = r#"
-- Standee Characters
-- Stores standee character profiles (seeded mock assets + user-generated)

CREATE TABLE IF NOT EXISTS standee_characters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  archetype TEXT NOT NULL,
  description TEXT NOT NULL,
  accent_colors JSONB NOT NULL,
  props JSONB NOT NULL,
  clothing TEXT NOT NULL,
  hair TEXT NOT NULL,
  pose TEXT NOT NULL,
  expression TEXT NOT NULL,
  is_mock BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_standee_characters_mock ON standee_characters(is_mock);
CREATE INDEX IF NOT EXISTS idx_standee_characters_created ON standee_characters(created_at DESC);
"#;

const MIGRATION_SQL_0011: &str = r#"
-- Deck Telemetry
-- Persistent execution tracking for Gastown TUI
-- Singleton row pattern (id = 1) like pipeline_state

CREATE TABLE IF NOT EXISTS deck_telemetry (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  schema_version INT NOT NULL DEFAULT 1,

  -- Cumulative counters
  convoys_spawned BIGINT NOT NULL DEFAULT 0,
  convoys_completed BIGINT NOT NULL DEFAULT 0,
  plans_executed BIGINT NOT NULL DEFAULT 0,
  phases_completed BIGINT NOT NULL DEFAULT 0,
  jobs_completed BIGINT NOT NULL DEFAULT 0,
  jobs_failed BIGINT NOT NULL DEFAULT 0,
  mails_sent BIGINT NOT NULL DEFAULT 0,
  mails_received BIGINT NOT NULL DEFAULT 0,
  mails_read BIGINT NOT NULL DEFAULT 0,
  commands_executed BIGINT NOT NULL DEFAULT 0,
  polecats_spawned BIGINT NOT NULL DEFAULT 0,
  gates_resolved BIGINT NOT NULL DEFAULT 0,
  manual_refreshes BIGINT NOT NULL DEFAULT 0,
  sessions_started BIGINT NOT NULL DEFAULT 0,

  -- Timestamps (unix epoch seconds)
  last_convoy_spawned BIGINT,
  last_convoy_completed BIGINT,
  last_job_completed BIGINT,
  last_mail_sent BIGINT,
  last_mail_received BIGINT,
  last_refresh BIGINT,
  last_saved BIGINT,
  created_at BIGINT,
  last_reset BIGINT
);

-- Insert default row
INSERT INTO deck_telemetry (id, created_at)
VALUES (1, EXTRACT(EPOCH FROM now())::BIGINT)
ON CONFLICT DO NOTHING;
"#;

const MIGRATION_SQL_0012: &str = r#"
-- Standee Characters Asset Type
-- Adds asset_type to distinguish characters vs buildings

ALTER TABLE standee_characters
ADD COLUMN IF NOT EXISTS asset_type TEXT NOT NULL DEFAULT 'character';

CREATE INDEX IF NOT EXISTS idx_standee_characters_asset_type ON standee_characters(asset_type);
"#;

const MIGRATION_SQL_0013: &str = r#"
-- Standee Cutout Queue
-- Background job queue for Blender standee cutout processing

CREATE TABLE IF NOT EXISTS standee_cutout_queue (
  id TEXT PRIMARY KEY,
  character_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  image_path TEXT NOT NULL,
  output_blend_path TEXT,
  error_message TEXT,
  retry_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cutout_queue_status ON standee_cutout_queue(status);
CREATE INDEX IF NOT EXISTS idx_cutout_queue_character ON standee_cutout_queue(character_id);
"#;

const MIGRATION_SQL_0014: &str = r#"
-- Persona Memory System
-- Stores interaction memories, preferences, and relationship events
-- Enables the concierge to learn and adapt over time

CREATE TABLE IF NOT EXISTS persona_memory (
  id TEXT PRIMARY KEY,
  persona_id TEXT NOT NULL,
  memory_type TEXT NOT NULL CHECK (memory_type IN (
    'interaction', 'preference', 'event', 'correction', 'feedback'
  )),
  content TEXT NOT NULL,
  weight FLOAT NOT NULL DEFAULT 1.0,
  session_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_persona_memory_persona ON persona_memory(persona_id);
CREATE INDEX IF NOT EXISTS idx_persona_memory_type ON persona_memory(memory_type);
CREATE INDEX IF NOT EXISTS idx_persona_memory_weight ON persona_memory(weight DESC);
CREATE INDEX IF NOT EXISTS idx_persona_memory_created ON persona_memory(created_at DESC);

-- Persona Preferences
-- Tracks inferred user preferences for response style
CREATE TABLE IF NOT EXISTS persona_preferences (
  id TEXT PRIMARY KEY,
  persona_id TEXT NOT NULL,
  preference_key TEXT NOT NULL,
  preference_value TEXT NOT NULL,
  confidence FLOAT NOT NULL DEFAULT 0.5,
  observation_count INT NOT NULL DEFAULT 1,
  last_observed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_persona_preference UNIQUE(persona_id, preference_key)
);

CREATE INDEX IF NOT EXISTS idx_persona_preferences_persona ON persona_preferences(persona_id);
CREATE INDEX IF NOT EXISTS idx_persona_preferences_key ON persona_preferences(preference_key);
"#;

const MIGRATION_SQL_0015: &str = r#"
-- Fix deck_telemetry schema mismatch
-- Add columns referenced by telemetry.rs but missing from original migration 0011

ALTER TABLE deck_telemetry ADD COLUMN IF NOT EXISTS dashboard_views BIGINT NOT NULL DEFAULT 0;
ALTER TABLE deck_telemetry ADD COLUMN IF NOT EXISTS last_dashboard_view BIGINT;
ALTER TABLE deck_telemetry ADD COLUMN IF NOT EXISTS last_agent_action BIGINT;
"#;

const MIGRATIONS: [(&str, &str); 15] = [
    ("0001_initial", MIGRATION_SQL_0001),
    ("0002_gear_loadout", MIGRATION_SQL_0002),
    ("0003_image_runs", MIGRATION_SQL_0003),
    ("0004_gear_system", MIGRATION_SQL_0004),
    ("0005_asset_pipeline", MIGRATION_SQL_0005),
    ("0006_tripo_task_id", MIGRATION_SQL_0006),
    ("0007_forge_suggestions", MIGRATION_SQL_0007),
    ("0008_deck_images", MIGRATION_SQL_0008),
    ("0009_standee_prompts", MIGRATION_SQL_0009),
    ("0010_standee_characters", MIGRATION_SQL_0010),
    ("0011_deck_telemetry", MIGRATION_SQL_0011),
    ("0012_standee_character_asset_type", MIGRATION_SQL_0012),
    ("0013_standee_cutout_queue", MIGRATION_SQL_0013),
    ("0014_persona_memory", MIGRATION_SQL_0014),
    ("0015_deck_telemetry_missing_cols", MIGRATION_SQL_0015),
];

pub fn apply_all() -> Result<()> {
    let mut client = connection::connect()?;

    client
        .batch_execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations (\n  version TEXT PRIMARY KEY,\n  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()\n);",
        )
        .map_err(|err| err.to_string())?;

    let existing = client
        .query("SELECT version FROM schema_migrations", &[])
        .map_err(|err| err.to_string())?
        .into_iter()
        .map(|row| row.get::<_, String>("version"))
        .collect::<std::collections::HashSet<_>>();

    for (version, sql) in MIGRATIONS {
        if existing.contains(version) {
            continue;
        }
        client
            .batch_execute(sql)
            .map_err(|err| err.to_string())?;
        client
            .execute(
                "INSERT INTO schema_migrations (version) VALUES ($1)",
                &[&version],
            )
            .map_err(|err| err.to_string())?;
    }
    Ok(())
}
