fn main() {
    // Set up panic hook to capture crashes
    std::panic::set_hook(Box::new(|panic_info| {
        eprintln!("=== PANIC CAUGHT ===");
        eprintln!("{}", panic_info);
        if let Some(location) = panic_info.location() {
            eprintln!("Location: {}:{}:{}", location.file(), location.line(), location.column());
        }
        eprintln!("====================");
    }));

    let manifest_dir = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let repo_root = manifest_dir.parent().unwrap_or(&manifest_dir).to_path_buf();
    let root_env = repo_root.join(".env.local");
    let tauri_env = manifest_dir.join(".env.local");
    dotenvy::from_path(&root_env).ok();
    dotenvy::from_path(&tauri_env).ok();
    dotenvy::dotenv().ok();
    tauri::Builder::default()
        .setup(move |app| {
            use serde::{Deserialize, Serialize};
            use std::fs;
            use std::path::PathBuf;
            use tauri::{GlobalShortcutManager, Manager, PhysicalPosition, PhysicalSize, Position, Size, WindowEvent};

            #[derive(Debug, Serialize, Deserialize, Default)]
            struct WindowState {
                width: Option<u32>,
                height: Option<u32>,
                x: Option<i32>,
                y: Option<i32>,
            }

            let window = app.get_window("main").ok_or("main window not found")?;
            let window_for_shortcut = window.clone();
            let state_path: PathBuf = app
                .path_resolver()
                .app_config_dir()
                .unwrap_or_else(|| repo_root.join(".tauri"));
            fs::create_dir_all(&state_path).ok();
            let state_file = state_path.join("window-state.json");

            if let Ok(raw) = fs::read_to_string(&state_file) {
                if let Ok(state) = serde_json::from_str::<WindowState>(&raw) {
                    if let (Some(width), Some(height)) = (state.width, state.height) {
                        let _ = window.set_size(Size::Physical(PhysicalSize { width, height }));
                    }
                    if let (Some(x), Some(y)) = (state.x, state.y) {
                        let _ = window.set_position(Position::Physical(PhysicalPosition { x, y }));
                    }
                }
            }

            let state_file_clone = state_file.clone();
            let window_for_events = window.clone();
            let window_for_event_callback = window_for_events.clone();
            window_for_events.on_window_event(move |event| {
                let mut state = WindowState::default();
                if let Ok(size) = window_for_event_callback.outer_size() {
                    state.width = Some(size.width);
                    state.height = Some(size.height);
                }
                if let Ok(pos) = window_for_event_callback.outer_position() {
                    state.x = Some(pos.x);
                    state.y = Some(pos.y);
                }
                match event {
                    WindowEvent::Resized(_) | WindowEvent::Moved(_) => {
                        if let Ok(serialized) = serde_json::to_string_pretty(&state) {
                            let _ = fs::write(&state_file_clone, serialized);
                        }
                    }
                    _ => {}
                }
            });

            let mut shortcut_manager = app.global_shortcut_manager();
            let _ = shortcut_manager.register("CmdOrCtrl+Shift+I", move || {
                let _ = window_for_shortcut.open_devtools();
                let _ = window_for_shortcut.set_focus();
            });

            // Start the background mesh queue processor
            cipherphall_core::mesh_queue::start_mesh_queue_processor(app.handle());

            // Start the background standee cutout queue processor
            cipherphall_core::standee_cutout_queue::start_cutout_queue_processor(app.handle());

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            cipherphall_core::commands::db_health_check,
            cipherphall_core::commands::scan_repos,
            cipherphall_core::commands::build_layout,
            cipherphall_core::commands::start_agent_run,
            cipherphall_core::commands::cancel_agent_run,
            cipherphall_core::commands::get_player_progression,
            cipherphall_core::commands::update_player_progression,
            cipherphall_core::commands::list_active_quests,
            cipherphall_core::commands::update_quest_status,
            cipherphall_core::commands::save_world_snapshot,
            cipherphall_core::commands::list_agent_events,
            cipherphall_core::commands::generate_image,
            cipherphall_core::commands::tripo_get_balance,
            cipherphall_core::commands::tripo_check_task,
            cipherphall_core::commands::generate_mesh_stub,
            cipherphall_core::commands::queue_mesh_job,
            cipherphall_core::commands::open_mesh_file,
            cipherphall_core::commands::ping,
            // Image run database commands
            cipherphall_core::commands::list_image_runs,
            cipherphall_core::commands::get_image_run,
            cipherphall_core::commands::get_image_runs_for_asset,
            cipherphall_core::commands::test_image_run_deserialize,
            cipherphall_core::commands::upsert_image_run,
            cipherphall_core::commands::delete_image_run,
            // Gear system commands
            cipherphall_core::commands::get_gear_catalog,
            cipherphall_core::commands::get_player_gear,
            cipherphall_core::commands::equip_gear,
            cipherphall_core::commands::unequip_gear,
            cipherphall_core::commands::grant_gear,
            cipherphall_core::commands::remove_gear,
            // Pipeline state commands (database-backed)
            cipherphall_core::commands::get_pipeline_state,
            cipherphall_core::commands::update_pipeline_state,
            cipherphall_core::commands::list_asset_states,
            cipherphall_core::commands::get_assets_by_status,
            cipherphall_core::commands::get_asset_state,
            cipherphall_core::commands::upsert_asset_state,
            cipherphall_core::commands::batch_upsert_asset_states,
            cipherphall_core::commands::delete_asset_state,
            cipherphall_core::commands::get_pipeline_stats,
            // Quest Forge suggestion commands
            cipherphall_core::commands::list_forge_suggestions,
            cipherphall_core::commands::list_forge_suggestions_by_status,
            cipherphall_core::commands::list_forge_suggestions_by_node,
            cipherphall_core::commands::get_forge_suggestion,
            cipherphall_core::commands::upsert_forge_suggestion,
            cipherphall_core::commands::batch_upsert_forge_suggestions,
            cipherphall_core::commands::update_forge_suggestion_status,
            cipherphall_core::commands::delete_forge_suggestion,
            cipherphall_core::commands::delete_forge_suggestions_by_node,
            // Agent orchestration commands (Gastown-inspired)
            cipherphall_core::commands::list_providers,
            cipherphall_core::commands::get_provider_config,
            cipherphall_core::commands::queue_vibe,
            cipherphall_core::commands::queue_agent_run,
            cipherphall_core::commands::get_work_queue,
            cipherphall_core::commands::get_incomplete_work,
            cipherphall_core::commands::get_work_unit,
            cipherphall_core::commands::cancel_work,
            cipherphall_core::commands::retry_work,
            cipherphall_core::commands::get_queue_stats,
            cipherphall_core::commands::run_recovery,
            cipherphall_core::commands::swarm_vibe,
            cipherphall_core::commands::get_swarm_stats,
            cipherphall_core::commands::compact_ledger,
            cipherphall_core::commands::archive_old_work,
            // Cipherphall Engine (standalone orchestrator)
            cipherphall_core::commands::engine_init,
            cipherphall_core::commands::engine_get_status,
            cipherphall_core::commands::engine_get_jobs,
            cipherphall_core::commands::engine_get_job_board,
            cipherphall_core::commands::engine_queue_job,
            cipherphall_core::commands::engine_get_operations,
            cipherphall_core::commands::engine_get_runners,
            cipherphall_core::commands::engine_cancel_job,
            cipherphall_core::commands::engine_retry_job,
            cipherphall_core::commands::engine_compact_ledger,
            // Deck images commands
            cipherphall_core::commands::list_deck_images,
            cipherphall_core::commands::get_deck_image,
            cipherphall_core::commands::insert_deck_images,
            cipherphall_core::commands::set_deck_image_locked,
            cipherphall_core::commands::archive_deck_image,
            cipherphall_core::commands::unarchive_deck_image,
            cipherphall_core::commands::archive_deck_images_batch,
            cipherphall_core::commands::delete_deck_image_permanently,
            cipherphall_core::commands::get_deck_image_counts,
            // Standee prompt history commands
            cipherphall_core::commands::list_standee_prompts,
            cipherphall_core::commands::get_standee_prompt,
            cipherphall_core::commands::insert_standee_prompt,
            cipherphall_core::commands::delete_standee_prompt,
            // Standee character profile commands
            cipherphall_core::commands::list_standee_characters,
            cipherphall_core::commands::upsert_standee_character,
            cipherphall_core::commands::delete_standee_character,
            cipherphall_core::commands::seed_standee_characters,
            cipherphall_core::commands::upsert_standee_characters_bulk,
            // Codex Standee Factory commands
            cipherphall_core::commands::check_codex_available,
            cipherphall_core::commands::orchestrate_standee_prompt,
            cipherphall_core::commands::orchestrate_sticker_prompt,
            cipherphall_core::commands::generate_standee_character_profile,
            cipherphall_core::commands::generate_standee_image,
            cipherphall_core::commands::generate_sticker_image,
            cipherphall_core::commands::upgrade_sticker_image,
            cipherphall_core::commands::get_latest_standee_image,
            cipherphall_core::commands::run_standee_mesh_batch,
            cipherphall_core::commands::get_standee_mesh_index,
            cipherphall_core::commands::upsert_standee_mesh_entry,
            cipherphall_core::commands::set_default_standee_mesh,
            cipherphall_core::commands::delete_standee_image_asset,
            cipherphall_core::commands::delete_standee_mesh_asset,
            cipherphall_core::commands::delete_standee_sticker_asset,
            cipherphall_core::commands::list_standee_sticker_assets,
            cipherphall_core::commands::get_default_standee_sticker,
            cipherphall_core::commands::set_default_standee_sticker,
            cipherphall_core::commands::get_default_standee_image,
            cipherphall_core::commands::set_default_standee_image,
            // Gas Town mail commands
            cipherphall_core::commands::gt_mail_send,
            // Standee cutout queue commands
            cipherphall_core::commands::queue_standee_cutout,
            cipherphall_core::commands::list_cutout_jobs,
            cipherphall_core::commands::get_cutout_job,
            // Persona memory system commands
            cipherphall_core::commands::save_persona_memory,
            cipherphall_core::commands::get_persona_memories,
            cipherphall_core::commands::get_session_memories,
            cipherphall_core::commands::get_relevant_memories,
            cipherphall_core::commands::delete_persona_memory,
            cipherphall_core::commands::clear_persona_memories,
            cipherphall_core::commands::save_persona_preference,
            cipherphall_core::commands::get_persona_preference,
            cipherphall_core::commands::get_persona_preferences,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
