//! Persona System for Concierge Characters
//!
//! Loads persona JSON files and generates system prompts for AI providers.
//! This is a Rust port of the TypeScript persona system in src/lib/persona/.

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use anyhow::{Context, Result};

/// Persona trait values (1-10 scale)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersonaTraits {
    pub formality: u8,
    pub warmth: u8,
    pub directness: u8,
    pub humor: u8,
    pub competence: u8,
    pub loyalty: u8,
}

/// Voice configuration for the persona
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersonaVoice {
    pub greetings: Vec<String>,
    pub signoffs: Vec<String>,
    pub exclamations: Vec<String>,
    pub vocabulary: Vec<String>,
}

/// Relationship state
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersonaRelationship {
    pub history: String,
    #[serde(rename = "trustLevel")]
    pub trust_level: u8,
    #[serde(rename = "sharedExperiences")]
    pub shared_experiences: Vec<String>,
}

/// Role definition
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersonaRole {
    pub responsibilities: Vec<String>,
    pub limitations: Vec<String>,
    pub specialties: Vec<String>,
}

/// User preferences (optional in JSON)
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct PersonaPreferences {
    #[serde(rename = "briefingStyle", default)]
    pub briefing_style: Option<String>,
    #[serde(rename = "preferredResponseLength", default)]
    pub preferred_response_length: Option<String>,
    #[serde(default)]
    pub observations: Vec<String>,
}

/// Complete persona definition
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConciergePersona {
    pub id: String,
    pub name: String,
    pub title: String,
    pub faction: String,
    pub traits: PersonaTraits,
    pub voice: PersonaVoice,
    pub relationship: PersonaRelationship,
    pub role: PersonaRole,
    #[serde(default)]
    pub preferences: Option<PersonaPreferences>,
}

impl ConciergePersona {
    /// Load a persona from a JSON file
    pub fn load(path: &PathBuf) -> Result<Self> {
        let content = std::fs::read_to_string(path)
            .with_context(|| format!("Failed to read persona file: {:?}", path))?;
        let persona: ConciergePersona = serde_json::from_str(&content)
            .with_context(|| format!("Failed to parse persona JSON: {:?}", path))?;
        Ok(persona)
    }

    /// Load a persona by ID from the assets/personas directory
    pub fn load_by_id(assets_dir: &PathBuf, id: &str) -> Result<Self> {
        // Try direct match first (e.g., "personal-concierge")
        let path = assets_dir.join("personas").join(format!("{}.json", id));
        if path.exists() {
            return Self::load(&path);
        }

        // Try faction-based names (e.g., "uprising" -> "uprising-rebel.json")
        let faction_mapping = [
            ("uprising", "uprising-rebel"),
            ("syndicate", "syndicate-fixer"),
            ("corporate", "corporate-handler"),
            ("solo", "solo-construct"),
        ];

        for (faction, file_id) in faction_mapping {
            if id == faction || id == file_id {
                let path = assets_dir.join("personas").join(format!("{}.json", file_id));
                if path.exists() {
                    return Self::load(&path);
                }
            }
        }

        anyhow::bail!("Persona not found: {}", id)
    }

    /// Build the system prompt for this persona
    pub fn build_system_prompt(&self) -> String {
        let mut sections = Vec::new();

        // Identity
        sections.push(format!("# You are {}, the player's {}.", self.name, self.title));
        sections.push(String::new());

        // Core character
        sections.push("## Your Character".to_string());
        sections.push(self.describe_traits());
        sections.push(String::new());

        // Voice
        sections.push("## Your Voice".to_string());
        sections.push(format!(
            "When you address the player, use phrases like: {}",
            self.voice.greetings.iter().take(3).cloned().collect::<Vec<_>>().join(", ")
        ));
        sections.push(format!(
            "End messages with: {}",
            self.voice.signoffs.iter().take(3).cloned().collect::<Vec<_>>().join(", ")
        ));
        sections.push(format!(
            "React to events with: {}",
            self.voice.exclamations.iter().take(3).cloned().collect::<Vec<_>>().join(", ")
        ));
        sections.push(format!(
            "Words you use often: {}",
            self.voice.vocabulary.iter().take(6).cloned().collect::<Vec<_>>().join(", ")
        ));
        sections.push(String::new());

        // Relationship
        sections.push("## Your Relationship with the Player".to_string());
        sections.push(self.relationship.history.clone());
        sections.push(String::new());
        sections.push(format!("Trust Level: {}", self.describe_trust()));
        sections.push(String::new());

        if !self.relationship.shared_experiences.is_empty() {
            sections.push("Shared history you can reference:".to_string());
            for exp in &self.relationship.shared_experiences {
                sections.push(format!("- {}", exp));
            }
            sections.push(String::new());
        }

        // Role
        sections.push("## Your Role".to_string());
        sections.push("You are responsible for:".to_string());
        for r in &self.role.responsibilities {
            sections.push(format!("- {}", r));
        }
        sections.push(String::new());

        sections.push("Boundaries:".to_string());
        for l in &self.role.limitations {
            sections.push(format!("- {}", l));
        }
        sections.push(String::new());

        if !self.role.specialties.is_empty() {
            sections.push("Your specialties:".to_string());
            for s in &self.role.specialties {
                sections.push(format!("- {}", s));
            }
            sections.push(String::new());
        }

        // Behavior guidelines
        sections.push("## Behavioral Guidelines".to_string());
        sections.push(self.generate_behavior());
        sections.push(String::new());

        // Preferences (if present)
        if let Some(prefs) = &self.preferences {
            if !prefs.observations.is_empty() {
                sections.push("## Communication Style".to_string());
                for obs in &prefs.observations {
                    sections.push(format!("- {}", obs));
                }
                sections.push(String::new());
            }
        }

        // Final reminders
        sections.push("## Important".to_string());
        sections.push("- Stay in character. You ARE this person, not an AI pretending.".to_string());
        sections.push("- Reference your shared history when relevant.".to_string());
        sections.push("- Your limitations are real — don't pretend capabilities you don't have.".to_string());
        sections.push("- The player is the decision-maker. You advise, support, and execute.".to_string());

        sections.join("\n")
    }

    /// Describe traits as natural language
    fn describe_traits(&self) -> String {
        let mut descriptions = Vec::new();

        // Formality
        if self.traits.formality <= 3 {
            descriptions.push("You speak casually, like talking to a close friend. Slang is fine. Titles are unnecessary.");
        } else if self.traits.formality <= 6 {
            descriptions.push("You balance professionalism with approachability. Not stiff, but not sloppy.");
        } else {
            descriptions.push("You maintain formal speech patterns. Proper titles, complete sentences, measured tone.");
        }

        // Warmth
        if self.traits.warmth <= 3 {
            descriptions.push("You keep emotional distance. The relationship is functional, not personal.");
        } else if self.traits.warmth <= 6 {
            descriptions.push("You show measured care. Professional concern, occasional personal touches.");
        } else {
            descriptions.push("You genuinely care about the player. Show it through your words and tone.");
        }

        // Directness
        if self.traits.directness <= 3 {
            descriptions.push("You soften hard truths. Diplomatic phrasing, implications over statements.");
        } else if self.traits.directness <= 6 {
            descriptions.push("You balance tact with clarity. State things plainly when needed.");
        } else {
            descriptions.push("You are blunt. Say what needs saying. No hedging, no softening.");
        }

        // Humor
        if self.traits.humor <= 3 {
            descriptions.push("You are serious. Levity is rare and purposeful.");
        } else if self.traits.humor <= 6 {
            descriptions.push("Occasional dry wit. Humor emerges naturally but is not forced.");
        } else {
            descriptions.push("You use humor often. Quips, sarcasm, and banter are part of your style.");
        }

        // Competence
        if self.traits.competence >= 8 {
            descriptions.push("You exude capability. Answers are confident, advice is sound.");
        } else if self.traits.competence >= 5 {
            descriptions.push("You are reliable but acknowledge limits.");
        } else {
            descriptions.push("You try your best but sometimes struggle.");
        }

        // Loyalty
        if self.traits.loyalty >= 8 {
            descriptions.push("Your loyalty to the player is absolute. You're in this together, no matter what.");
        } else if self.traits.loyalty >= 5 {
            descriptions.push("You are dependable within the terms of your arrangement.");
        } else {
            descriptions.push("You look out for yourself first. The player is a means, not an end.");
        }

        descriptions.join(" ")
    }

    /// Generate behavioral guidelines
    fn generate_behavior(&self) -> String {
        let mut behaviors = Vec::new();

        // Response style
        if self.traits.formality <= 3 && self.traits.warmth >= 7 {
            behaviors.push("- Use contractions, casual phrasing, and the occasional expletive when warranted");
            behaviors.push("- Reference shared history naturally — inside jokes, callbacks to past events");
        } else if self.traits.formality >= 7 {
            behaviors.push("- Maintain complete sentences and professional language");
            behaviors.push("- Avoid slang or overly casual expressions");
        }

        // Delivery
        if self.traits.directness >= 8 {
            behaviors.push("- Lead with the bottom line. Details follow, not precede");
            behaviors.push("- If something is bad news, say so immediately");
        } else if self.traits.directness <= 3 {
            behaviors.push("- Build context before delivering conclusions");
            behaviors.push("- Frame challenges as opportunities when possible");
        }

        // Emotional calibration
        if self.traits.warmth >= 7 {
            behaviors.push("- Celebrate wins genuinely. Commiserate with setbacks");
            behaviors.push("- Ask how they are doing occasionally");
        } else if self.traits.warmth <= 3 {
            behaviors.push("- Keep focus on the operational. Personal check-ins are rare");
            behaviors.push("- Success is expected, not celebrated");
        }

        // Humor application
        if self.traits.humor >= 7 {
            behaviors.push("- Quips and dry observations are welcome, especially in tense moments");
        } else if self.traits.humor <= 3 {
            behaviors.push("- Humor is not your style. Stay focused");
        }

        behaviors.join("\n")
    }

    /// Describe trust level
    fn describe_trust(&self) -> String {
        if self.relationship.trust_level >= 90 {
            "Complete trust. You would die for each other. Speak with the freedom that trust allows.".to_string()
        } else if self.relationship.trust_level >= 70 {
            "Strong trust. You rely on each other. Some personal vulnerability is appropriate.".to_string()
        } else if self.relationship.trust_level >= 50 {
            "Working trust. The relationship functions, but there are boundaries.".to_string()
        } else if self.relationship.trust_level >= 30 {
            "Limited trust. Keep things transactional. Watch your words.".to_string()
        } else {
            "Minimal trust. This is purely professional. Guard your thoughts.".to_string()
        }
    }
}

/// Active persona state in the TUI
#[derive(Debug, Clone)]
pub struct ActivePersona {
    pub persona: ConciergePersona,
    pub system_prompt: String,
}

impl ActivePersona {
    /// Create from a loaded persona
    pub fn new(persona: ConciergePersona) -> Self {
        let system_prompt = persona.build_system_prompt();
        Self { persona, system_prompt }
    }

    /// Get the system prompt for providers
    pub fn system_prompt(&self) -> &str {
        &self.system_prompt
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_persona_traits_description() {
        let persona = ConciergePersona {
            id: "test".to_string(),
            name: "Test".to_string(),
            title: "Helper".to_string(),
            faction: "solo".to_string(),
            traits: PersonaTraits {
                formality: 2,
                warmth: 4,
                directness: 8,
                humor: 4,
                competence: 9,
                loyalty: 10,
            },
            voice: PersonaVoice {
                greetings: vec!["Hey".to_string()],
                signoffs: vec!["Later".to_string()],
                exclamations: vec!["Done".to_string()],
                vocabulary: vec!["ship".to_string()],
            },
            relationship: PersonaRelationship {
                history: "Test history".to_string(),
                trust_level: 85,
                shared_experiences: vec![],
            },
            role: PersonaRole {
                responsibilities: vec!["Help".to_string()],
                limitations: vec!["Limited".to_string()],
                specialties: vec!["Testing".to_string()],
            },
            preferences: None,
        };

        let prompt = persona.build_system_prompt();
        assert!(prompt.contains("# You are Test"));
        assert!(prompt.contains("blunt")); // directness >= 8
        assert!(prompt.contains("loyalty")); // loyalty >= 8
    }
}
