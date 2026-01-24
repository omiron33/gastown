use crate::Result;
use crate::db::connection;
use serde_json::json;
use uuid::Uuid;

/// Seed starter gear templates
pub fn seed_gear_templates() -> Result<()> {
    let mut client = connection::connect()?;

    // Check if gear templates already exist
    let existing = client
        .query_opt(
            "SELECT id FROM gear_templates WHERE slug = $1",
            &[&"worn-neural-jack"],
        )
        .map_err(|err| err.to_string())?;

    if existing.is_some() {
        return Ok(());
    }

    // Starter gear (common)
    let starter_gear = vec![
        (
            "worn-neural-jack",
            "Worn Neural Jack",
            "A basic neural interface. Scratched but functional.",
            Some("Standard issue for Latchpoint's newest arrivals."),
            "head",
            "common",
            1,
            json!({"perception": 1}),
            "icons/gear/head/worn-neural-jack.png",
        ),
        (
            "street-runner-vest",
            "Street Runner Vest",
            "Lightweight armor favored by courier runners.",
            Some("Flexible enough to run, tough enough to survive."),
            "chest",
            "common",
            1,
            json!({"nerve": 2, "armor": 5}),
            "icons/gear/chest/street-runner-vest.png",
        ),
        (
            "data-gloves",
            "Data Gloves",
            "Haptic feedback gloves for terminal interaction.",
            None::<&str>,
            "hands",
            "common",
            1,
            json!({"control": 1, "hackPower": 2}),
            "icons/gear/hands/data-gloves.png",
        ),
        (
            "utility-belt",
            "Utility Belt",
            "Standard belt with tool pouches.",
            None::<&str>,
            "waist",
            "common",
            1,
            json!({"flow": 1}),
            "icons/gear/waist/utility-belt.png",
        ),
        (
            "runner-boots",
            "Runner Boots",
            "Soft-soled boots for quiet movement.",
            None::<&str>,
            "feet",
            "common",
            1,
            json!({"flow": 2}),
            "icons/gear/feet/runner-boots.png",
        ),
        (
            "basic-sidearm",
            "Basic Sidearm",
            "Standard issue pistol. Reliable if unimpressive.",
            Some("Point and click interface."),
            "mainHand",
            "common",
            1,
            json!({"control": 1}),
            "icons/gear/weapon/basic-sidearm.png",
        ),
    ];

    for (slug, name, description, flavor_text, slot, rarity, required_level, stats, icon_path) in starter_gear {
        client
            .execute(
                "INSERT INTO gear_templates (id, slug, name, description, flavor_text, slot, rarity, required_level, stats, icon_path)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
                &[
                    &Uuid::new_v4(),
                    &slug,
                    &name,
                    &description,
                    &flavor_text,
                    &slot,
                    &rarity,
                    &required_level,
                    &stats,
                    &icon_path,
                ],
            )
            .map_err(|err| err.to_string())?;
    }

    // Quest reward gear (uncommon)
    let reward_gear = vec![
        (
            "signal-spike-visor",
            "Signal Spike Visor",
            "Enhanced visor with signal detection overlay.",
            Some("See what others miss."),
            "head",
            "uncommon",
            2,
            json!({"perception": 3, "hackPower": 1}),
            "icons/gear/head/signal-spike-visor.png",
        ),
        (
            "reinforced-exoframe",
            "Reinforced Exoframe",
            "Light exoskeleton with ballistic weave.",
            None::<&str>,
            "chest",
            "uncommon",
            2,
            json!({"nerve": 4, "armor": 12}),
            "icons/gear/chest/reinforced-exoframe.png",
        ),
        (
            "quickdraw-holster",
            "Quickdraw Holster",
            "Magnetic holster for rapid weapon access.",
            None::<&str>,
            "waist",
            "uncommon",
            2,
            json!({"flow": 2, "cooldownReduction": 5}),
            "icons/gear/waist/quickdraw-holster.png",
        ),
        (
            "modded-sidearm",
            "Modded Sidearm",
            "Custom pistol with improved accuracy.",
            None::<&str>,
            "mainHand",
            "uncommon",
            2,
            json!({"control": 3, "critChance": 5}),
            "icons/gear/weapon/modded-sidearm.png",
        ),
    ];

    for (slug, name, description, flavor_text, slot, rarity, required_level, stats, icon_path) in reward_gear {
        client
            .execute(
                "INSERT INTO gear_templates (id, slug, name, description, flavor_text, slot, rarity, required_level, stats, icon_path)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
                &[
                    &Uuid::new_v4(),
                    &slug,
                    &name,
                    &description,
                    &flavor_text,
                    &slot,
                    &rarity,
                    &required_level,
                    &stats,
                    &icon_path,
                ],
            )
            .map_err(|err| err.to_string())?;
    }

    Ok(())
}

pub fn seed_onboarding_templates() -> Result<()> {
    let mut client = connection::connect()?;
    let existing = client
        .query_opt(
            "SELECT id FROM quest_templates WHERE slug = $1",
            &[&"onboarding-signal-spike"],
        )
        .map_err(|err| err.to_string())?;

    if existing.is_some() {
        return Ok(());
    }

    let reward_id = Uuid::new_v4();
    let quest_id = Uuid::new_v4();
    let objective_id = Uuid::new_v4();

    client
        .execute(
            "INSERT INTO reward_bundles (id, base_xp, base_creds, items, programs, deck_modules, risk_multipliers) VALUES ($1, $2, $3, $4, $5, $6, $7)",
            &[
                &reward_id,
                &120,
                &250,
                &json!([]),
                &json!([]),
                &json!([]),
                &json!({"low": 1.0, "medium": 1.3, "high": 1.6}),
            ],
        )
        .map_err(|err| err.to_string())?;

    client
        .execute(
            "INSERT INTO quest_templates (id, slug, title, archetype, category, narrative_beats, reward_bundle_id) VALUES ($1, $2, $3, $4, $5, $6, $7)",
            &[
                &quest_id,
                &"onboarding-signal-spike",
                &"Signal Spike",
                &"onboarding",
                &"tutorial",
                &json!(["boot", "signal_spike"]),
                &reward_id,
            ],
        )
        .map_err(|err| err.to_string())?;

    client
        .execute(
            "INSERT INTO objective_templates (id, quest_template_id, type, target_tags, target_count, spawn_rules) VALUES ($1, $2, $3, $4, $5, $6)",
            &[
                &objective_id,
                &quest_id,
                &"scan",
                &json!(["repo"]),
                &3,
                &json!({"district": "core", "density": "medium"}),
            ],
        )
        .map_err(|err| err.to_string())?;

    Ok(())
}
