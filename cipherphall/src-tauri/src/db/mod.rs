use crate::Result;

pub mod connection;
pub mod migrations;
pub mod player;
pub mod quest;
pub mod repo;
pub mod agent;
pub mod seed;
pub mod retention;
pub mod image_run;
pub mod gear;
pub mod pipeline;
pub mod forge;
pub mod deck_images;
pub mod standee_prompts;
pub mod standee_characters;
pub mod standee_cutout;
pub mod persona;

pub fn health_check() -> Result<()> {
    connection::ping()?;
    migrations::apply_all()?;
    seed::seed_onboarding_templates()?;
    seed::seed_gear_templates()?;
    Ok(())
}
