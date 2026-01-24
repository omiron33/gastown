use crate::orchestration::types::{LedgerEntry, QueueStats, WorkStatus, WorkUnit};
use crate::Result;
use std::fs::{self, File, OpenOptions};
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};

/// The .grid directory contains all orchestration state
const GRID_DIR: &str = ".grid";
const LEDGER_FILE: &str = "ledger.jsonl";
#[allow(dead_code)]
const LEDGER_LOCK: &str = "ledger.lock";

/// Ledger manager for persistent work unit storage
pub struct Ledger {
    grid_dir: PathBuf,
    ledger_path: PathBuf,
}

impl Ledger {
    /// Create a new ledger at the given root path
    pub fn new(root_path: &Path) -> Result<Self> {
        let grid_dir = root_path.join(GRID_DIR);
        let ledger_path = grid_dir.join(LEDGER_FILE);

        Ok(Self {
            grid_dir,
            ledger_path,
        })
    }

    /// Create a ledger at the default location (current working directory)
    pub fn default_location() -> Result<Self> {
        let cwd = std::env::current_dir().map_err(|e| e.to_string())?;
        Self::new(&cwd)
    }

    /// Ensure the .grid directory exists
    pub fn ensure_dir(&self) -> Result<()> {
        if !self.grid_dir.exists() {
            fs::create_dir_all(&self.grid_dir).map_err(|e| {
                format!("Failed to create .grid directory: {}", e)
            })?;
        }
        Ok(())
    }

    /// Check if ledger exists
    pub fn exists(&self) -> bool {
        self.ledger_path.exists()
    }

    /// Append a work unit to the ledger (atomic write)
    pub fn append(&self, work_unit: &WorkUnit) -> Result<()> {
        self.ensure_dir()?;

        let entry = LedgerEntry::new(work_unit.clone());
        let json = serde_json::to_string(&entry).map_err(|e| e.to_string())?;

        // Atomic append: write to temp file, then append
        let temp_path = self.grid_dir.join(format!(".ledger-{}.tmp", uuid::Uuid::new_v4()));

        {
            let mut temp_file = File::create(&temp_path).map_err(|e| {
                format!("Failed to create temp ledger file: {}", e)
            })?;
            writeln!(temp_file, "{}", json).map_err(|e| {
                format!("Failed to write to temp ledger file: {}", e)
            })?;
            temp_file.sync_all().map_err(|e| {
                format!("Failed to sync temp ledger file: {}", e)
            })?;
        }

        // Append temp content to main ledger
        let temp_content = fs::read_to_string(&temp_path).map_err(|e| e.to_string())?;

        let mut ledger_file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&self.ledger_path)
            .map_err(|e| format!("Failed to open ledger file: {}", e))?;

        ledger_file.write_all(temp_content.as_bytes()).map_err(|e| {
            format!("Failed to append to ledger: {}", e)
        })?;
        ledger_file.sync_all().map_err(|e| {
            format!("Failed to sync ledger file: {}", e)
        })?;

        // Clean up temp file
        let _ = fs::remove_file(&temp_path);

        Ok(())
    }

    /// Read all work units from the ledger
    pub fn read_all(&self) -> Result<Vec<WorkUnit>> {
        if !self.exists() {
            return Ok(Vec::new());
        }

        let file = File::open(&self.ledger_path).map_err(|e| {
            format!("Failed to open ledger file: {}", e)
        })?;
        let reader = BufReader::new(file);

        let mut units: std::collections::HashMap<String, WorkUnit> = std::collections::HashMap::new();

        for line in reader.lines() {
            let line = line.map_err(|e| format!("Failed to read ledger line: {}", e))?;
            if line.trim().is_empty() {
                continue;
            }

            let entry: LedgerEntry = serde_json::from_str(&line).map_err(|e| {
                format!("Failed to parse ledger entry: {} - line: {}", e, line)
            })?;

            // Later entries override earlier ones (append-only with updates)
            units.insert(entry.work_unit.id.clone(), entry.work_unit);
        }

        Ok(units.into_values().collect())
    }

    /// Get a specific work unit by ID
    pub fn get(&self, id: &str) -> Result<Option<WorkUnit>> {
        let units = self.read_all()?;
        Ok(units.into_iter().find(|u| u.id == id))
    }

    /// Get all incomplete work units (queued, running, checkpointed)
    pub fn get_incomplete(&self) -> Result<Vec<WorkUnit>> {
        let units = self.read_all()?;
        Ok(units
            .into_iter()
            .filter(|u| !u.status.is_terminal())
            .collect())
    }

    /// Get work units by status
    pub fn get_by_status(&self, status: WorkStatus) -> Result<Vec<WorkUnit>> {
        let units = self.read_all()?;
        Ok(units.into_iter().filter(|u| u.status == status).collect())
    }

    /// Get work units that are running (need recovery check)
    pub fn get_running(&self) -> Result<Vec<WorkUnit>> {
        self.get_by_status(WorkStatus::Running)
    }

    /// Get work units that are queued (ready to dispatch)
    pub fn get_queued(&self) -> Result<Vec<WorkUnit>> {
        self.get_by_status(WorkStatus::Queued)
    }

    /// Update a work unit in the ledger (appends new entry)
    pub fn update(&self, work_unit: &WorkUnit) -> Result<()> {
        self.append(work_unit)
    }

    /// Get queue statistics
    pub fn stats(&self) -> Result<QueueStats> {
        let units = self.read_all()?;
        let mut stats = QueueStats::default();

        for unit in units {
            match unit.status {
                WorkStatus::Queued => stats.queued += 1,
                WorkStatus::Running => stats.running += 1,
                WorkStatus::Checkpointed => stats.checkpointed += 1,
                WorkStatus::Done => stats.done += 1,
                WorkStatus::Failed => stats.failed += 1,
                WorkStatus::Cancelled => stats.cancelled += 1,
                WorkStatus::Abandoned => stats.abandoned += 1,
            }
        }

        Ok(stats)
    }

    /// Get the ledger file path (for debugging/display)
    pub fn path(&self) -> &Path {
        &self.ledger_path
    }

    /// Compact the ledger by keeping only the latest state for each work unit
    pub fn compact(&self) -> Result<()> {
        let units = self.read_all()?;

        // Create a new temp ledger
        let temp_path = self.grid_dir.join(".ledger-compact.tmp");
        {
            let mut temp_file = File::create(&temp_path).map_err(|e| e.to_string())?;

            for unit in units {
                let entry = LedgerEntry::new(unit);
                let json = serde_json::to_string(&entry).map_err(|e| e.to_string())?;
                writeln!(temp_file, "{}", json).map_err(|e| e.to_string())?;
            }

            temp_file.sync_all().map_err(|e| e.to_string())?;
        }

        // Atomic replace
        fs::rename(&temp_path, &self.ledger_path).map_err(|e| {
            format!("Failed to replace ledger during compaction: {}", e)
        })?;

        Ok(())
    }

    /// Archive completed work older than the specified hours
    pub fn archive_old(&self, older_than_hours: f64) -> Result<usize> {
        let units = self.read_all()?;
        let mut archived = 0;
        let mut remaining = Vec::new();

        for unit in units {
            if unit.status.is_terminal() && unit.age_hours() > older_than_hours {
                archived += 1;
                // Could write to an archive file here if needed
            } else {
                remaining.push(unit);
            }
        }

        // Rewrite ledger with only remaining units
        if archived > 0 {
            let temp_path = self.grid_dir.join(".ledger-archive.tmp");
            {
                let mut temp_file = File::create(&temp_path).map_err(|e| e.to_string())?;

                for unit in remaining {
                    let entry = LedgerEntry::new(unit);
                    let json = serde_json::to_string(&entry).map_err(|e| e.to_string())?;
                    writeln!(temp_file, "{}", json).map_err(|e| e.to_string())?;
                }

                temp_file.sync_all().map_err(|e| e.to_string())?;
            }

            fs::rename(&temp_path, &self.ledger_path).map_err(|e| e.to_string())?;
        }

        Ok(archived)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    fn create_test_ledger() -> (Ledger, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let ledger = Ledger::new(temp_dir.path()).unwrap();
        (ledger, temp_dir)
    }

    #[test]
    fn test_ledger_ensure_dir() {
        let (ledger, _temp) = create_test_ledger();
        ledger.ensure_dir().unwrap();
        assert!(ledger.grid_dir.exists());
    }

    #[test]
    fn test_ledger_append_and_read() {
        let (ledger, _temp) = create_test_ledger();

        let work = WorkUnit::new_agent_run("claude", "/repo", Some("Q001"));
        ledger.append(&work).unwrap();

        let units = ledger.read_all().unwrap();
        assert_eq!(units.len(), 1);
        assert_eq!(units[0].id, work.id);
        assert_eq!(units[0].provider, "claude");
    }

    #[test]
    fn test_ledger_get_by_id() {
        let (ledger, _temp) = create_test_ledger();

        let work1 = WorkUnit::new_agent_run("claude", "/repo1", None);
        let work2 = WorkUnit::new_agent_run("codex", "/repo2", None);

        ledger.append(&work1).unwrap();
        ledger.append(&work2).unwrap();

        let found = ledger.get(&work1.id).unwrap();
        assert!(found.is_some());
        assert_eq!(found.unwrap().provider, "claude");

        let not_found = ledger.get("nonexistent").unwrap();
        assert!(not_found.is_none());
    }

    #[test]
    fn test_ledger_update_overwrites() {
        let (ledger, _temp) = create_test_ledger();

        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        let id = work.id.clone();

        ledger.append(&work).unwrap();

        work.mark_running();
        ledger.update(&work).unwrap();

        let units = ledger.read_all().unwrap();
        assert_eq!(units.len(), 1);
        assert_eq!(units[0].status, WorkStatus::Running);
        assert_eq!(units[0].id, id);
    }

    #[test]
    fn test_ledger_get_incomplete() {
        let (ledger, _temp) = create_test_ledger();

        let mut work1 = WorkUnit::new_agent_run("claude", "/repo1", None);
        let mut work2 = WorkUnit::new_agent_run("codex", "/repo2", None);
        let work3 = WorkUnit::new_vibe("claude", "test", None);

        work1.mark_running();
        work2.mark_done();
        // work3 stays queued

        ledger.append(&work1).unwrap();
        ledger.append(&work2).unwrap();
        ledger.append(&work3).unwrap();

        let incomplete = ledger.get_incomplete().unwrap();
        assert_eq!(incomplete.len(), 2);
    }

    #[test]
    fn test_ledger_stats() {
        let (ledger, _temp) = create_test_ledger();

        let mut work1 = WorkUnit::new_agent_run("claude", "/repo1", None);
        let mut work2 = WorkUnit::new_agent_run("codex", "/repo2", None);
        let work3 = WorkUnit::new_vibe("claude", "test", None);

        work1.mark_running();
        work2.mark_done();

        ledger.append(&work1).unwrap();
        ledger.append(&work2).unwrap();
        ledger.append(&work3).unwrap();

        let stats = ledger.stats().unwrap();
        assert_eq!(stats.running, 1);
        assert_eq!(stats.done, 1);
        assert_eq!(stats.queued, 1);
        assert_eq!(stats.total(), 3);
        assert_eq!(stats.active(), 2);
    }

    #[test]
    fn test_ledger_compact() {
        let (ledger, _temp) = create_test_ledger();

        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        ledger.append(&work).unwrap();

        work.mark_running();
        ledger.update(&work).unwrap();

        work.mark_done();
        ledger.update(&work).unwrap();

        // Before compaction, ledger has 3 entries
        ledger.compact().unwrap();

        // After compaction, only 1 entry per work unit
        let units = ledger.read_all().unwrap();
        assert_eq!(units.len(), 1);
        assert_eq!(units[0].status, WorkStatus::Done);
    }

    #[test]
    fn test_ledger_empty_read() {
        let (ledger, _temp) = create_test_ledger();
        let units = ledger.read_all().unwrap();
        assert!(units.is_empty());
    }
}
