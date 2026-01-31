//! Request Handler
//!
//! Handles incoming requests from runners and returns responses.

use std::path::PathBuf;
use std::sync::Arc;

use crate::engine::types::{
    Callsign, JobSummary, OperationSummary, Provider, Runner, RunnerId,
};
use crate::engine::ledger::Ledger;
use crate::engine::checkpoint::{CheckpointManager, CheckpointBuilder};

use super::protocol::{Request, Response};

/// Handles requests from runners
pub struct RequestHandler {
    ledger: Arc<Ledger>,
    checkpoint_manager: Arc<CheckpointManager>,
    #[allow(dead_code)]
    working_dir: PathBuf,
}

impl RequestHandler {
    /// Create a new request handler
    pub fn new(
        ledger: Arc<Ledger>,
        checkpoint_manager: Arc<CheckpointManager>,
        working_dir: PathBuf,
    ) -> Self {
        Self {
            ledger,
            checkpoint_manager,
            working_dir,
        }
    }

    /// Handle a request and return a response
    pub async fn handle(&self, request: Request, current_runner_id: Option<String>) -> Response {
        match request {
            Request::Ping => Response::Pong,

            Request::JackIn {
                callsign,
                provider,
                capabilities,
            } => self.handle_jack_in(callsign, provider, capabilities),

            Request::JackOut { runner_id, reason } => {
                self.handle_jack_out(runner_id, reason)
            }

            Request::Heartbeat { runner_id } => {
                self.handle_heartbeat(runner_id)
            }

            Request::RequestWork { runner_id } => {
                self.handle_request_work(runner_id)
            }

            Request::ClaimJob { runner_id, job_id } => {
                self.handle_claim_job(runner_id, job_id)
            }

            Request::Progress { job_id, percent, message } => {
                self.handle_progress(job_id, percent, message)
            }

            Request::CacheData { job_id, step, state, summary } => {
                self.handle_cache_data(job_id, step, state, summary)
            }

            Request::Extracted { job_id, summary, artifacts } => {
                self.handle_extracted(job_id, summary, artifacts, current_runner_id)
            }

            Request::Flatlined { job_id, error, recoverable } => {
                self.handle_flatlined(job_id, error, recoverable, current_runner_id)
            }

            Request::GetJobBoard => self.handle_get_job_board(),

            Request::GetOperations => self.handle_get_operations(),

            Request::GetMyJobs { runner_id } => {
                self.handle_get_my_jobs(runner_id)
            }

            Request::GetStatus => self.handle_get_status(),
        }
    }

    fn handle_jack_in(&self, callsign: String, provider: String, capabilities: Vec<String>) -> Response {
        let provider_type = match provider.to_lowercase().as_str() {
            "claude" => Provider::Claude,
            "codex" => Provider::Codex,
            _ => Provider::Custom(provider),
        };

        let runner = Runner::new(
            Callsign::new(&callsign),
            provider_type,
            capabilities,
        );

        let runner_id = runner.id.clone();

        match self.ledger.runner_jacked_in(runner) {
            Ok(_) => Response::JackedIn {
                runner_id: runner_id.to_string(),
                callsign,
            },
            Err(e) => Response::error("jack_in_failed", e.to_string()),
        }
    }

    fn handle_jack_out(&self, runner_id: String, reason: Option<String>) -> Response {
        match self.ledger.runner_jacked_out(RunnerId::from_str(&runner_id), reason) {
            Ok(_) => Response::ack("jack_out"),
            Err(e) => Response::error("jack_out_failed", e.to_string()),
        }
    }

    fn handle_heartbeat(&self, runner_id: String) -> Response {
        // Update heartbeat in ledger
        match self.ledger.append(crate::engine::types::LedgerEvent::RunnerHeartbeat {
            runner_id: RunnerId::from_str(&runner_id),
        }) {
            Ok(_) => Response::ack("heartbeat"),
            Err(e) => Response::error("heartbeat_failed", e.to_string()),
        }
    }

    fn handle_request_work(&self, runner_id: String) -> Response {
        // Get next queued job
        let jobs = self.ledger.get_queued_jobs();

        if let Some(job) = jobs.into_iter().next() {
            // Assign the job
            let rid = RunnerId::from_str(&runner_id);
            if let Err(e) = self.ledger.assign_job(job.id.clone(), rid) {
                return Response::error("assign_failed", e.to_string());
            }

            Response::JobAssigned {
                job: JobSummary::from(&job),
                prompt: job.prompt.clone(),
            }
        } else {
            Response::NoWork
        }
    }

    fn handle_claim_job(&self, runner_id: String, job_id: String) -> Response {
        let rid = RunnerId::from_str(&runner_id);
        let jid = crate::engine::types::JobId::from_str(&job_id);

        // Check if job exists and is queued
        match self.ledger.get_job(&jid) {
            Some(job) => {
                if !matches!(job.status, crate::engine::types::JobStatus::Queued) {
                    return Response::error("not_queued", "Job is not in queued state");
                }

                if let Err(e) = self.ledger.assign_job(jid, rid) {
                    return Response::error("claim_failed", e.to_string());
                }

                Response::JobAssigned {
                    job: JobSummary::from(&job),
                    prompt: job.prompt.clone(),
                }
            }
            None => Response::error("not_found", "Job not found"),
        }
    }

    fn handle_progress(&self, job_id: String, percent: u8, message: Option<String>) -> Response {
        let jid = crate::engine::types::JobId::from_str(&job_id);

        match self.ledger.job_progress(jid, percent, message) {
            Ok(_) => Response::ack("progress"),
            Err(e) => Response::error("progress_failed", e.to_string()),
        }
    }

    fn handle_cache_data(&self, job_id: String, step: u32, state: serde_json::Value, summary: String) -> Response {
        let jid = crate::engine::types::JobId::from_str(&job_id);

        let checkpoint = CheckpointBuilder::new(jid.clone(), step)
            .state(state)
            .summary(&summary)
            .build();

        match self.checkpoint_manager.save(&checkpoint) {
            Ok(_) => {
                // Record in ledger
                let _ = self.ledger.append(crate::engine::types::LedgerEvent::CheckpointSaved {
                    checkpoint,
                });
                Response::ack("cache_data")
            }
            Err(e) => Response::error("cache_failed", e.to_string()),
        }
    }

    fn handle_extracted(&self, job_id: String, summary: String, artifacts: Vec<String>, runner_id: Option<String>) -> Response {
        let jid = crate::engine::types::JobId::from_str(&job_id);
        let rid = runner_id.map(|r| RunnerId::from_str(&r)).unwrap_or_else(RunnerId::new);

        match self.ledger.job_extracted(jid, rid, summary, artifacts) {
            Ok(_) => Response::ack("extracted"),
            Err(e) => Response::error("extracted_failed", e.to_string()),
        }
    }

    fn handle_flatlined(&self, job_id: String, error: String, recoverable: bool, runner_id: Option<String>) -> Response {
        let jid = crate::engine::types::JobId::from_str(&job_id);
        let rid = runner_id.map(|r| RunnerId::from_str(&r));

        match self.ledger.job_flatlined(jid, rid, error, recoverable) {
            Ok(_) => Response::ack("flatlined"),
            Err(e) => Response::error("flatlined_failed", e.to_string()),
        }
    }

    fn handle_get_job_board(&self) -> Response {
        let jobs = self.ledger.get_queued_jobs();
        let summaries: Vec<JobSummary> = jobs.iter().map(JobSummary::from).collect();

        Response::JobBoard { jobs: summaries }
    }

    fn handle_get_operations(&self) -> Response {
        let ops = self.ledger.get_operations();
        let summaries: Vec<OperationSummary> = ops.iter().map(OperationSummary::from).collect();

        Response::Operations { operations: summaries }
    }

    fn handle_get_my_jobs(&self, runner_id: String) -> Response {
        let rid = RunnerId::from_str(&runner_id);
        let jobs = self.ledger.get_jobs_for_runner(&rid);
        let summaries: Vec<JobSummary> = jobs.iter().map(JobSummary::from).collect();

        Response::MyJobs { jobs: summaries }
    }

    fn handle_get_status(&self) -> Response {
        let stats = self.ledger.stats();

        Response::Status {
            runners_online: stats.runners_online,
            runners_total: stats.runners_total,
            jobs_queued: stats.jobs_queued,
            jobs_running: stats.jobs_running,
            jobs_completed: stats.jobs_completed,
            jobs_failed: stats.jobs_failed,
            total_nuyen: stats.total_nuyen,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    fn create_test_handler() -> (RequestHandler, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let ledger = Arc::new(Ledger::new(temp_dir.path()).unwrap());
        let checkpoint_manager = Arc::new(CheckpointManager::new(temp_dir.path()).unwrap());

        let handler = RequestHandler::new(ledger, checkpoint_manager, temp_dir.path().to_path_buf());
        (handler, temp_dir)
    }

    #[tokio::test]
    async fn test_ping() {
        let (handler, _temp) = create_test_handler();
        let response = handler.handle(Request::Ping, None).await;
        assert!(matches!(response, Response::Pong));
    }

    #[tokio::test]
    async fn test_jack_in() {
        let (handler, _temp) = create_test_handler();

        let response = handler
            .handle(
                Request::JackIn {
                    callsign: "RAZOR".into(),
                    provider: "codex".into(),
                    capabilities: vec!["rust".into()],
                },
                None,
            )
            .await;

        match response {
            Response::JackedIn { callsign, .. } => assert_eq!(callsign, "RAZOR"),
            _ => panic!("Expected JackedIn response"),
        }
    }

    #[tokio::test]
    async fn test_get_status() {
        let (handler, _temp) = create_test_handler();

        let response = handler.handle(Request::GetStatus, None).await;

        match response {
            Response::Status { runners_online, .. } => assert_eq!(runners_online, 0),
            _ => panic!("Expected Status response"),
        }
    }

    #[tokio::test]
    async fn test_request_work_empty() {
        let (handler, _temp) = create_test_handler();

        let response = handler.handle(Request::RequestWork {
            runner_id: "runner-123".into(),
        }, None).await;

        assert!(matches!(response, Response::NoWork));
    }
}
