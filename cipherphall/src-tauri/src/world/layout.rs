use crate::Result;
use super::scanner::RepoInfo;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CityTransform {
    pub position: Vector3,
    pub rotation: Vector3,
    pub scale: Vector3,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Vector3 {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CityEntity {
    pub id: String,
    #[serde(rename = "type")]
    pub entity_type: String,
    pub repo_id: Option<String>,
    pub district_id: String,
    pub transform: CityTransform,
    pub state: Value,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WorldLayoutResult {
    pub world_state_id: String,
    pub seed: String,
    pub generated_at: String,
    pub entities: Vec<CityEntity>,
}

fn hash_seed(input: &str) -> String {
    let mut hasher = DefaultHasher::new();
    input.hash(&mut hasher);
    format!("{:x}", hasher.finish())
}

fn make_transform(x: f32, y: f32, z: f32, scale: f32) -> CityTransform {
    CityTransform {
        position: Vector3 { x, y, z },
        rotation: Vector3 { x: 0.0, y: 0.0, z: 0.0 },
        scale: Vector3 {
            x: scale,
            y: scale,
            z: scale,
        },
    }
}

fn default_generated_at() -> String {
    format!("{}", chrono::Utc::now().to_rfc3339())
}

pub fn build_layout(repos: &[RepoInfo]) -> Result<WorldLayoutResult> {
    let mut sorted = repos.to_vec();
    sorted.sort_by(|a, b| a.path.cmp(&b.path));

    let seed_input = sorted
        .iter()
        .map(|repo| repo.id.as_str())
        .collect::<Vec<_>>()
        .join("|");
    let seed = hash_seed(&seed_input);

    let mut entities = Vec::new();

    let hub_district_id = "hub-latchpoint".to_string();
    entities.push(CityEntity {
        id: "entity-hub-core".to_string(),
        entity_type: "building".to_string(),
        repo_id: None,
        district_id: hub_district_id.clone(),
        transform: make_transform(0.0, 0.0, 0.0, 1.5),
        state: json!({
            "label": "Latchpoint Yard",
            "activity_tier": "stable"
        }),
    });
    entities.push(CityEntity {
        id: "marker-hub-spawn".to_string(),
        entity_type: "marker".to_string(),
        repo_id: None,
        district_id: hub_district_id,
        transform: make_transform(0.0, 0.5, 0.0, 0.8),
        state: json!({
            "label": "Hub Spawn",
            "marker_type": "hub_spawn"
        }),
    });

    let count = sorted.len().max(1) as f32;
    let grid = count.sqrt().ceil().max(1.0) as i32;
    let spacing = 12.0f32;
    let center_offset = (grid as f32 - 1.0) / 2.0;

    for (index, repo) in sorted.iter().enumerate() {
        let row = (index as i32) / grid;
        let col = (index as i32) % grid;
        let x = (col as f32 - center_offset) * spacing;
        let z = (row as f32 - center_offset) * spacing;
        let district_id = format!("district-{}", repo.id);

        entities.push(CityEntity {
            id: format!("entity-{}", repo.id),
            entity_type: "building".to_string(),
            repo_id: Some(repo.id.clone()),
            district_id: district_id.clone(),
            transform: make_transform(x, 0.0, z, 1.0),
            state: json!({
                "label": repo.name,
                "activity_tier": repo.activity_tier,
                "size_bytes": repo.size_bytes,
                "file_count": repo.file_count
            }),
        });

        entities.push(CityEntity {
            id: format!("marker-quest-{}", repo.id),
            entity_type: "marker".to_string(),
            repo_id: Some(repo.id.clone()),
            district_id,
            transform: make_transform(x, 1.0, z, 0.6),
            state: json!({
                "label": "Active Objective",
                "marker_type": "quest"
            }),
        });
    }

    Ok(WorldLayoutResult {
        world_state_id: format!("world-{}", seed),
        seed,
        generated_at: default_generated_at(),
        entities,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // Vector3 Tests
    // ========================================================================

    #[test]
    fn test_vector3_creation() {
        let v = Vector3 { x: 1.0, y: 2.0, z: 3.0 };
        assert_eq!(v.x, 1.0);
        assert_eq!(v.y, 2.0);
        assert_eq!(v.z, 3.0);
    }

    #[test]
    fn test_vector3_serialization() {
        let v = Vector3 { x: 10.5, y: 20.5, z: 30.5 };
        let json = serde_json::to_string(&v).unwrap();
        assert!(json.contains("10.5"));
        assert!(json.contains("20.5"));
        assert!(json.contains("30.5"));
    }

    #[test]
    fn test_vector3_deserialization() {
        let json = r#"{"x": 5.0, "y": 10.0, "z": 15.0}"#;
        let v: Vector3 = serde_json::from_str(json).unwrap();
        assert_eq!(v.x, 5.0);
        assert_eq!(v.y, 10.0);
        assert_eq!(v.z, 15.0);
    }

    #[test]
    fn test_vector3_clone() {
        let v1 = Vector3 { x: 1.0, y: 2.0, z: 3.0 };
        let v2 = v1.clone();
        assert_eq!(v1.x, v2.x);
        assert_eq!(v1.y, v2.y);
        assert_eq!(v1.z, v2.z);
    }

    // ========================================================================
    // CityTransform Tests
    // ========================================================================

    #[test]
    fn test_city_transform_creation() {
        let transform = CityTransform {
            position: Vector3 { x: 1.0, y: 2.0, z: 3.0 },
            rotation: Vector3 { x: 0.0, y: 90.0, z: 0.0 },
            scale: Vector3 { x: 1.0, y: 1.0, z: 1.0 },
        };
        assert_eq!(transform.position.x, 1.0);
        assert_eq!(transform.rotation.y, 90.0);
        assert_eq!(transform.scale.z, 1.0);
    }

    #[test]
    fn test_city_transform_serialization() {
        let transform = CityTransform {
            position: Vector3 { x: 0.0, y: 0.0, z: 0.0 },
            rotation: Vector3 { x: 0.0, y: 0.0, z: 0.0 },
            scale: Vector3 { x: 2.0, y: 2.0, z: 2.0 },
        };
        let json = serde_json::to_string(&transform).unwrap();
        assert!(json.contains("\"position\""));
        assert!(json.contains("\"rotation\""));
        assert!(json.contains("\"scale\""));
    }

    #[test]
    fn test_make_transform_helper() {
        let t = make_transform(5.0, 10.0, 15.0, 2.0);
        assert_eq!(t.position.x, 5.0);
        assert_eq!(t.position.y, 10.0);
        assert_eq!(t.position.z, 15.0);
        assert_eq!(t.scale.x, 2.0);
        assert_eq!(t.scale.y, 2.0);
        assert_eq!(t.scale.z, 2.0);
        assert_eq!(t.rotation.x, 0.0);
        assert_eq!(t.rotation.y, 0.0);
        assert_eq!(t.rotation.z, 0.0);
    }

    // ========================================================================
    // CityEntity Tests
    // ========================================================================

    #[test]
    fn test_city_entity_building() {
        let entity = CityEntity {
            id: "entity-123".to_string(),
            entity_type: "building".to_string(),
            repo_id: Some("repo-abc".to_string()),
            district_id: "district-1".to_string(),
            transform: make_transform(0.0, 0.0, 0.0, 1.0),
            state: json!({"label": "Test Building"}),
        };
        assert_eq!(entity.entity_type, "building");
        assert!(entity.repo_id.is_some());
    }

    #[test]
    fn test_city_entity_marker() {
        let entity = CityEntity {
            id: "marker-spawn".to_string(),
            entity_type: "marker".to_string(),
            repo_id: None,
            district_id: "hub".to_string(),
            transform: make_transform(0.0, 0.5, 0.0, 0.8),
            state: json!({"marker_type": "hub_spawn"}),
        };
        assert_eq!(entity.entity_type, "marker");
        assert!(entity.repo_id.is_none());
    }

    #[test]
    fn test_city_entity_serialization() {
        let entity = CityEntity {
            id: "test-entity".to_string(),
            entity_type: "building".to_string(),
            repo_id: None,
            district_id: "test-district".to_string(),
            transform: make_transform(1.0, 2.0, 3.0, 1.0),
            state: json!({}),
        };
        let json = serde_json::to_string(&entity).unwrap();
        assert!(json.contains("\"id\":\"test-entity\""));
        assert!(json.contains("\"type\":\"building\"")); // Note: serializes as "type" due to rename
        assert!(json.contains("\"district_id\":\"test-district\""));
    }

    // ========================================================================
    // WorldLayoutResult Tests
    // ========================================================================

    #[test]
    fn test_world_layout_result_serialization() {
        let result = WorldLayoutResult {
            world_state_id: "world-abc123".to_string(),
            seed: "abc123".to_string(),
            generated_at: "2024-01-01T00:00:00Z".to_string(),
            entities: vec![],
        };
        let json = serde_json::to_string(&result).unwrap();
        assert!(json.contains("\"world_state_id\":\"world-abc123\""));
        assert!(json.contains("\"seed\":\"abc123\""));
        assert!(json.contains("\"entities\":[]"));
    }

    // ========================================================================
    // hash_seed Tests
    // ========================================================================

    #[test]
    fn test_hash_seed_deterministic() {
        let hash1 = hash_seed("test-input");
        let hash2 = hash_seed("test-input");
        assert_eq!(hash1, hash2);
    }

    #[test]
    fn test_hash_seed_different_inputs() {
        let hash1 = hash_seed("input-a");
        let hash2 = hash_seed("input-b");
        assert_ne!(hash1, hash2);
    }

    #[test]
    fn test_hash_seed_hex_format() {
        let hash = hash_seed("any-input");
        assert!(hash.chars().all(|c| c.is_ascii_hexdigit()));
    }

    // ========================================================================
    // build_layout Tests
    // ========================================================================

    #[test]
    fn test_build_layout_empty_repos() {
        let repos: Vec<RepoInfo> = vec![];
        let result = build_layout(&repos).unwrap();
        // Should have hub entities even with no repos
        assert!(!result.entities.is_empty());
        assert!(result.world_state_id.starts_with("world-"));
    }

    #[test]
    fn test_build_layout_single_repo() {
        let repos = vec![RepoInfo {
            id: "repo-1".to_string(),
            name: "test-repo".to_string(),
            path: "/path/to/repo".to_string(),
            size_bytes: 1024,
            file_count: 10,
            last_commit_epoch: 1704067200,
            recent_commit_count: 5,
            total_commit_count: 100,
            activity_tier: "high".to_string(),
        }];
        let result = build_layout(&repos).unwrap();
        // Hub entities (2) + repo entities (2: building + marker)
        assert_eq!(result.entities.len(), 4);
    }

    #[test]
    fn test_build_layout_multiple_repos() {
        let repos = vec![
            RepoInfo {
                id: "repo-a".to_string(),
                name: "repo-a".to_string(),
                path: "/repos/a".to_string(),
                size_bytes: 1000,
                file_count: 5,
                last_commit_epoch: 0,
                recent_commit_count: 0,
                total_commit_count: 10,
                activity_tier: "low".to_string(),
            },
            RepoInfo {
                id: "repo-b".to_string(),
                name: "repo-b".to_string(),
                path: "/repos/b".to_string(),
                size_bytes: 2000,
                file_count: 10,
                last_commit_epoch: 0,
                recent_commit_count: 2,
                total_commit_count: 20,
                activity_tier: "medium".to_string(),
            },
        ];
        let result = build_layout(&repos).unwrap();
        // Hub entities (2) + 2 repos * 2 entities each = 6
        assert_eq!(result.entities.len(), 6);
    }

    #[test]
    fn test_build_layout_deterministic_seed() {
        let repos = vec![RepoInfo {
            id: "repo-x".to_string(),
            name: "test".to_string(),
            path: "/test".to_string(),
            size_bytes: 0,
            file_count: 0,
            last_commit_epoch: 0,
            recent_commit_count: 0,
            total_commit_count: 0,
            activity_tier: "low".to_string(),
        }];
        let result1 = build_layout(&repos).unwrap();
        let result2 = build_layout(&repos).unwrap();
        assert_eq!(result1.seed, result2.seed);
        assert_eq!(result1.world_state_id, result2.world_state_id);
    }

    #[test]
    fn test_build_layout_hub_entities_present() {
        let repos: Vec<RepoInfo> = vec![];
        let result = build_layout(&repos).unwrap();
        let hub_core = result.entities.iter().find(|e| e.id == "entity-hub-core");
        let hub_spawn = result.entities.iter().find(|e| e.id == "marker-hub-spawn");
        assert!(hub_core.is_some());
        assert!(hub_spawn.is_some());
    }

    #[test]
    fn test_build_layout_entity_types() {
        let repos = vec![RepoInfo {
            id: "r1".to_string(),
            name: "repo".to_string(),
            path: "/repo".to_string(),
            size_bytes: 0,
            file_count: 0,
            last_commit_epoch: 0,
            recent_commit_count: 0,
            total_commit_count: 0,
            activity_tier: "low".to_string(),
        }];
        let result = build_layout(&repos).unwrap();
        let buildings: Vec<_> = result.entities.iter()
            .filter(|e| e.entity_type == "building")
            .collect();
        let markers: Vec<_> = result.entities.iter()
            .filter(|e| e.entity_type == "marker")
            .collect();
        assert_eq!(buildings.len(), 2); // hub + repo
        assert_eq!(markers.len(), 2); // hub spawn + quest marker
    }
}
