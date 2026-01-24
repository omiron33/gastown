use crate::Result;
use serde::{Deserialize, Serialize};
use std::{
    collections::HashSet,
    fs,
    hash::{Hash, Hasher},
    path::{Path, PathBuf},
    process::Command,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

const MAX_SCAN_DEPTH: usize = 3;
const MAX_FILE_BYTES: u64 = 50 * 1024 * 1024;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct RepoInfo {
    pub id: String,
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub file_count: u64,
    pub last_commit_epoch: i64,
    pub recent_commit_count: u32,
    pub total_commit_count: u32,
    pub activity_tier: String,
}

fn is_git_repo(path: &Path) -> bool {
    path.join(".git").is_dir()
}

fn should_skip_dir(path: &Path) -> bool {
    if let Some(name) = path.file_name().and_then(|value| value.to_str()) {
        matches!(name, ".git" | "node_modules" | "dist" | "target" | ".turbo")
    } else {
        false
    }
}

fn collect_repo_paths(root: &Path) -> Vec<PathBuf> {
    let mut found = HashSet::new();
    let mut queue = vec![(root.to_path_buf(), 0usize)];

    while let Some((path, depth)) = queue.pop() {
        if depth > MAX_SCAN_DEPTH || should_skip_dir(&path) {
            continue;
        }

        if is_git_repo(&path) {
            found.insert(path.clone());
            continue;
        }

        let entries = match fs::read_dir(&path) {
            Ok(entries) => entries,
            Err(_) => continue,
        };

        for entry in entries.flatten() {
            let next_path = entry.path();
            if next_path.is_dir() {
                queue.push((next_path, depth + 1));
            }
        }
    }

    let mut repos: Vec<PathBuf> = found.into_iter().collect();
    repos.sort();
    repos
}

fn hash_string(input: &str) -> String {
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    input.hash(&mut hasher);
    format!("{:x}", hasher.finish())
}

fn now_epoch() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or(Duration::from_secs(0))
        .as_secs() as i64
}

fn repo_name(path: &Path) -> String {
    path.file_name()
        .and_then(|value| value.to_str())
        .map(|value| value.to_string())
        .unwrap_or_else(|| "root".to_string())
}

fn run_git_count(path: &Path, args: &[&str]) -> u32 {
    let output = Command::new("git")
        .arg("-C")
        .arg(path)
        .args(args)
        .output();

    match output {
        Ok(result) if result.status.success() => String::from_utf8_lossy(&result.stdout)
            .trim()
            .parse::<u32>()
            .unwrap_or(0),
        _ => 0,
    }
}

fn run_git_last_commit(path: &Path) -> i64 {
    let output = Command::new("git")
        .arg("-C")
        .arg(path)
        .args(["log", "-1", "--format=%ct"])
        .output();

    match output {
        Ok(result) if result.status.success() => String::from_utf8_lossy(&result.stdout)
            .trim()
            .parse::<i64>()
            .unwrap_or(0),
        _ => 0,
    }
}

fn activity_tier(last_commit_epoch: i64, now_epoch: i64) -> String {
    if last_commit_epoch <= 0 {
        return "low".to_string();
    }
    let delta_days = (now_epoch - last_commit_epoch) as f64 / 86_400.0;
    if delta_days <= 7.0 {
        "high".to_string()
    } else if delta_days <= 30.0 {
        "medium".to_string()
    } else {
        "low".to_string()
    }
}

fn walk_repo_metrics(path: &Path) -> (u64, u64) {
    let mut stack = vec![path.to_path_buf()];
    let mut total_bytes = 0u64;
    let mut total_files = 0u64;

    while let Some(entry) = stack.pop() {
        if should_skip_dir(&entry) {
            continue;
        }

        let entries = match fs::read_dir(&entry) {
            Ok(entries) => entries,
            Err(_) => continue,
        };

        for item in entries.flatten() {
            let next_path = item.path();
            if next_path.is_dir() {
                stack.push(next_path);
            } else if next_path.is_file() {
                if let Ok(metadata) = item.metadata() {
                    if metadata.len() <= MAX_FILE_BYTES {
                        total_bytes += metadata.len();
                        total_files += 1;
                    }
                }
            }
        }
    }

    (total_bytes, total_files)
}

pub fn scan_repos(root: &str) -> Result<Vec<RepoInfo>> {
    let root_path = PathBuf::from(root);
    if !root_path.exists() {
        return Ok(vec![]);
    }

    let now = now_epoch();
    let repos = collect_repo_paths(&root_path)
        .into_iter()
        .map(|path| {
            let name = repo_name(&path);
            let id = format!("repo-{}", hash_string(path.to_string_lossy().as_ref()));
            let last_commit_epoch = run_git_last_commit(&path);
            let recent_commit_count =
                run_git_count(&path, &["rev-list", "--count", "--since=30 days ago", "--all"]);
            let total_commit_count = run_git_count(&path, &["rev-list", "--count", "--all"]);
            let (size_bytes, file_count) = walk_repo_metrics(&path);

            RepoInfo {
                id,
                name,
                path: path.to_string_lossy().to_string(),
                size_bytes,
                file_count,
                last_commit_epoch,
                recent_commit_count,
                total_commit_count,
                activity_tier: activity_tier(last_commit_epoch, now),
            }
        })
        .collect();

    Ok(repos)
}

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // RepoInfo Tests
    // ========================================================================

    #[test]
    fn test_repo_info_serialization() {
        let info = RepoInfo {
            id: "repo-abc123".to_string(),
            name: "test-repo".to_string(),
            path: "/path/to/repo".to_string(),
            size_bytes: 1024,
            file_count: 10,
            last_commit_epoch: 1704067200,
            recent_commit_count: 5,
            total_commit_count: 100,
            activity_tier: "high".to_string(),
        };
        let json = serde_json::to_string(&info).unwrap();
        assert!(json.contains("\"id\":\"repo-abc123\""));
        assert!(json.contains("\"name\":\"test-repo\""));
        assert!(json.contains("\"activity_tier\":\"high\""));
    }

    #[test]
    fn test_repo_info_deserialization() {
        let json = r#"{
            "id": "repo-xyz",
            "name": "my-repo",
            "path": "/repos/my-repo",
            "size_bytes": 2048,
            "file_count": 20,
            "last_commit_epoch": 1700000000,
            "recent_commit_count": 3,
            "total_commit_count": 50,
            "activity_tier": "medium"
        }"#;
        let info: RepoInfo = serde_json::from_str(json).unwrap();
        assert_eq!(info.id, "repo-xyz");
        assert_eq!(info.name, "my-repo");
        assert_eq!(info.activity_tier, "medium");
    }

    #[test]
    fn test_repo_info_clone() {
        let info = RepoInfo {
            id: "repo-1".to_string(),
            name: "repo".to_string(),
            path: "/path".to_string(),
            size_bytes: 100,
            file_count: 5,
            last_commit_epoch: 0,
            recent_commit_count: 0,
            total_commit_count: 0,
            activity_tier: "low".to_string(),
        };
        let cloned = info.clone();
        assert_eq!(info.id, cloned.id);
        assert_eq!(info.name, cloned.name);
    }

    // ========================================================================
    // activity_tier Tests
    // ========================================================================

    #[test]
    fn test_activity_tier_high() {
        let now = 1704067200; // 2024-01-01
        let recent = now - (3 * 86400); // 3 days ago
        assert_eq!(activity_tier(recent, now), "high");
    }

    #[test]
    fn test_activity_tier_high_boundary() {
        let now = 1704067200;
        let exactly_7_days = now - (7 * 86400);
        assert_eq!(activity_tier(exactly_7_days, now), "high");
    }

    #[test]
    fn test_activity_tier_medium() {
        let now = 1704067200;
        let two_weeks = now - (14 * 86400);
        assert_eq!(activity_tier(two_weeks, now), "medium");
    }

    #[test]
    fn test_activity_tier_medium_boundary() {
        let now = 1704067200;
        let exactly_30_days = now - (30 * 86400);
        assert_eq!(activity_tier(exactly_30_days, now), "medium");
    }

    #[test]
    fn test_activity_tier_low() {
        let now = 1704067200;
        let old = now - (60 * 86400); // 60 days ago
        assert_eq!(activity_tier(old, now), "low");
    }

    #[test]
    fn test_activity_tier_zero_epoch() {
        let now = 1704067200;
        assert_eq!(activity_tier(0, now), "low");
    }

    #[test]
    fn test_activity_tier_negative_epoch() {
        let now = 1704067200;
        assert_eq!(activity_tier(-100, now), "low");
    }

    // ========================================================================
    // should_skip_dir Tests
    // ========================================================================

    #[test]
    fn test_should_skip_git() {
        assert!(should_skip_dir(Path::new("/some/path/.git")));
    }

    #[test]
    fn test_should_skip_node_modules() {
        assert!(should_skip_dir(Path::new("/project/node_modules")));
    }

    #[test]
    fn test_should_skip_dist() {
        assert!(should_skip_dir(Path::new("/project/dist")));
    }

    #[test]
    fn test_should_skip_target() {
        assert!(should_skip_dir(Path::new("/rust/project/target")));
    }

    #[test]
    fn test_should_skip_turbo() {
        assert!(should_skip_dir(Path::new("/monorepo/.turbo")));
    }

    #[test]
    fn test_should_not_skip_src() {
        assert!(!should_skip_dir(Path::new("/project/src")));
    }

    #[test]
    fn test_should_not_skip_regular_dir() {
        assert!(!should_skip_dir(Path::new("/project/components")));
    }

    // ========================================================================
    // is_git_repo Tests
    // ========================================================================

    #[test]
    fn test_is_git_repo_with_temp_dir() {
        use std::fs;
        let temp_dir = std::env::temp_dir().join("test_git_repo_check");
        let _ = fs::remove_dir_all(&temp_dir);
        fs::create_dir_all(&temp_dir).unwrap();

        // Not a git repo initially
        assert!(!is_git_repo(&temp_dir));

        // Create .git directory
        fs::create_dir(temp_dir.join(".git")).unwrap();
        assert!(is_git_repo(&temp_dir));

        // Cleanup
        let _ = fs::remove_dir_all(&temp_dir);
    }

    // ========================================================================
    // hash_string Tests
    // ========================================================================

    #[test]
    fn test_hash_string_deterministic() {
        let hash1 = hash_string("test-input");
        let hash2 = hash_string("test-input");
        assert_eq!(hash1, hash2);
    }

    #[test]
    fn test_hash_string_different_inputs() {
        let hash1 = hash_string("input1");
        let hash2 = hash_string("input2");
        assert_ne!(hash1, hash2);
    }

    #[test]
    fn test_hash_string_empty() {
        let hash = hash_string("");
        assert!(!hash.is_empty());
    }

    #[test]
    fn test_hash_string_hex_format() {
        let hash = hash_string("test");
        // Should be hexadecimal characters only
        assert!(hash.chars().all(|c| c.is_ascii_hexdigit()));
    }

    // ========================================================================
    // repo_name Tests
    // ========================================================================

    #[test]
    fn test_repo_name_simple() {
        let name = repo_name(Path::new("/home/user/projects/myrepo"));
        assert_eq!(name, "myrepo");
    }

    #[test]
    fn test_repo_name_nested() {
        let name = repo_name(Path::new("/deep/nested/path/repo-name"));
        assert_eq!(name, "repo-name");
    }

    #[test]
    fn test_repo_name_root_fallback() {
        // Path without a file name component returns "root"
        let name = repo_name(Path::new("/"));
        assert_eq!(name, "root");
    }

    // ========================================================================
    // now_epoch Tests
    // ========================================================================

    #[test]
    fn test_now_epoch_reasonable_value() {
        let epoch = now_epoch();
        // Should be after year 2020 (epoch > 1577836800)
        assert!(epoch > 1577836800);
        // Should be before year 2100 (just a sanity check)
        assert!(epoch < 4102444800);
    }

    // ========================================================================
    // scan_repos Tests
    // ========================================================================

    #[test]
    fn test_scan_repos_nonexistent_path() {
        let result = scan_repos("/this/path/does/not/exist/at/all").unwrap();
        assert!(result.is_empty());
    }

    #[test]
    fn test_scan_repos_empty_dir() {
        use std::fs;
        let temp_dir = std::env::temp_dir().join("test_scan_repos_empty");
        let _ = fs::remove_dir_all(&temp_dir);
        fs::create_dir_all(&temp_dir).unwrap();

        let result = scan_repos(temp_dir.to_str().unwrap()).unwrap();
        assert!(result.is_empty());

        let _ = fs::remove_dir_all(&temp_dir);
    }

    // ========================================================================
    // Constants Tests
    // ========================================================================

    #[test]
    fn test_max_scan_depth_reasonable() {
        assert!(MAX_SCAN_DEPTH > 0);
        assert!(MAX_SCAN_DEPTH < 10);
    }

    #[test]
    fn test_max_file_bytes_reasonable() {
        assert!(MAX_FILE_BYTES > 1024 * 1024); // More than 1MB
        assert!(MAX_FILE_BYTES <= 100 * 1024 * 1024); // Less than 100MB
    }
}
