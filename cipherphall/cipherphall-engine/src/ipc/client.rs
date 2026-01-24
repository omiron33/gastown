//! IPC Client
//!
//! Client library for external CLIs to connect to the engine.

use std::path::{Path, PathBuf};
use std::time::Duration;

use anyhow::{Context, Result};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::UnixStream;

use super::protocol::{Message, Request, Response};

/// Client for connecting to the engine's IPC server
pub struct IpcClient {
    socket_path: PathBuf,
    stream: UnixStream,
    buffer: Vec<u8>,
    pending_data: Vec<u8>,
    reconnect_attempts: usize,
    reconnect_backoff: Duration,
}

impl IpcClient {
    /// Connect to the engine's IPC server
    pub async fn connect(socket_path: &Path) -> Result<Self> {
        Self::connect_with_retry(socket_path, 3, Duration::from_millis(200)).await
    }

    /// Connect with retry settings
    pub async fn connect_with_retry(
        socket_path: &Path,
        attempts: usize,
        backoff: Duration,
    ) -> Result<Self> {
        let attempts = attempts.max(1);
        let mut last_error: Option<anyhow::Error> = None;
        let mut stream: Option<UnixStream> = None;

        for attempt in 0..attempts {
            match UnixStream::connect(socket_path).await {
                Ok(s) => {
                    stream = Some(s);
                    break;
                }
                Err(e) => {
                    last_error = Some(anyhow::Error::from(e));
                    if attempt + 1 < attempts {
                        tokio::time::sleep(backoff).await;
                    }
                }
            }
        }

        let stream = stream.with_context(|| {
            format!(
                "Failed to connect to socket after {} attempts: {:?}",
                attempts, last_error
            )
        })?;

        Ok(Self {
            socket_path: socket_path.to_path_buf(),
            stream,
            buffer: vec![0u8; 65536],
            pending_data: Vec::new(),
            reconnect_attempts: attempts,
            reconnect_backoff: backoff,
        })
    }

    /// Send a request and wait for a response
    pub async fn request(&mut self, request: Request) -> Result<Response> {
        let mut attempt = 0;
        loop {
            // Encode and send request
            let message = Message::encode_request(&request)?;
            if let Err(e) = self.stream.write_all(&message.to_framed()).await {
                if self.should_reconnect_io(&e, attempt) {
                    attempt += 1;
                    self.reconnect().await?;
                    continue;
                }
                return Err(e.into());
            }

            match self.read_response().await {
                Ok(response) => return Ok(response),
                Err(e) => {
                    if self.should_reconnect_err(&e, attempt) {
                        attempt += 1;
                        self.reconnect().await?;
                        continue;
                    }
                    return Err(e);
                }
            }
        }
    }

    /// Read a response from the stream
    async fn read_response(&mut self) -> Result<Response> {
        loop {
            // Try to parse a complete message from pending data
            if let Some((message, consumed)) = Message::from_framed(&self.pending_data) {
                self.pending_data = self.pending_data[consumed..].to_vec();
                return Ok(message.decode_response()?);
            }

            // Need more data
            let n = self.stream.read(&mut self.buffer).await?;
            if n == 0 {
                anyhow::bail!("Connection closed");
            }

            self.pending_data.extend_from_slice(&self.buffer[..n]);
        }
    }

    /// Attempt to reconnect to the IPC server
    pub async fn reconnect(&mut self) -> Result<()> {
        let mut last_error: Option<anyhow::Error> = None;
        for attempt in 0..self.reconnect_attempts {
            match UnixStream::connect(&self.socket_path).await {
                Ok(stream) => {
                    self.stream = stream;
                    self.pending_data.clear();
                    return Ok(());
                }
                Err(e) => {
                    last_error = Some(anyhow::Error::from(e));
                    if attempt + 1 < self.reconnect_attempts {
                        tokio::time::sleep(self.reconnect_backoff).await;
                    }
                }
            }
        }

        Err(anyhow::anyhow!(
            "Failed to reconnect after {} attempts: {}",
            self.reconnect_attempts,
            last_error.map(|e| e.to_string()).unwrap_or_else(|| "unknown error".into())
        ))
    }

    fn should_reconnect_io(&self, err: &std::io::Error, attempt: usize) -> bool {
        if attempt + 1 >= self.reconnect_attempts {
            return false;
        }

        matches!(
            err.kind(),
            std::io::ErrorKind::BrokenPipe
                | std::io::ErrorKind::ConnectionReset
                | std::io::ErrorKind::ConnectionAborted
                | std::io::ErrorKind::NotConnected
        )
    }

    fn should_reconnect_err(&self, err: &anyhow::Error, attempt: usize) -> bool {
        if attempt + 1 >= self.reconnect_attempts {
            return false;
        }

        let message = err.to_string().to_lowercase();
        message.contains("connection closed") || message.contains("broken pipe")
    }

    /// Jack in to the grid
    pub async fn jack_in(
        &mut self,
        callsign: &str,
        provider: &str,
        capabilities: Vec<String>,
    ) -> Result<(String, String)> {
        let response = self.request(Request::JackIn {
            callsign: callsign.into(),
            provider: provider.into(),
            capabilities,
        }).await?;

        match response {
            Response::JackedIn { runner_id, callsign } => Ok((runner_id, callsign)),
            Response::Error { code, message } => {
                anyhow::bail!("Jack-in failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Jack out from the grid
    pub async fn jack_out(&mut self, runner_id: &str, reason: Option<String>) -> Result<()> {
        let response = self.request(Request::JackOut {
            runner_id: runner_id.into(),
            reason,
        }).await?;

        match response {
            Response::Ack { .. } => Ok(()),
            Response::Error { code, message } => {
                anyhow::bail!("Jack-out failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Send a heartbeat
    pub async fn heartbeat(&mut self, runner_id: &str) -> Result<()> {
        let response = self.request(Request::Heartbeat {
            runner_id: runner_id.into(),
        }).await?;

        match response {
            Response::Ack { .. } => Ok(()),
            Response::Error { code, message } => {
                anyhow::bail!("Heartbeat failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Request work from the job board
    pub async fn request_work(&mut self, runner_id: &str) -> Result<Option<(crate::engine::types::JobSummary, String)>> {
        let response = self.request(Request::RequestWork {
            runner_id: runner_id.into(),
        }).await?;

        match response {
            Response::JobAssigned { job, prompt } => Ok(Some((job, prompt))),
            Response::NoWork => Ok(None),
            Response::Error { code, message } => {
                anyhow::bail!("Request work failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Claim a specific job
    pub async fn claim_job(&mut self, runner_id: &str, job_id: &str) -> Result<Option<(crate::engine::types::JobSummary, String)>> {
        let response = self.request(Request::ClaimJob {
            runner_id: runner_id.into(),
            job_id: job_id.into(),
        }).await?;

        match response {
            Response::JobAssigned { job, prompt } => Ok(Some((job, prompt))),
            Response::Error { code, message } => {
                anyhow::bail!("Claim job failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Report progress on a job
    pub async fn progress(&mut self, job_id: &str, percent: u8, message: Option<String>) -> Result<()> {
        let response = self.request(Request::Progress {
            job_id: job_id.into(),
            percent,
            message,
        }).await?;

        match response {
            Response::Ack { .. } => Ok(()),
            Response::Error { code, message } => {
                anyhow::bail!("Progress failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Cache data (checkpoint)
    pub async fn cache_data(
        &mut self,
        job_id: &str,
        step: u32,
        state: serde_json::Value,
        summary: &str,
    ) -> Result<()> {
        let response = self.request(Request::CacheData {
            job_id: job_id.into(),
            step,
            state,
            summary: summary.into(),
        }).await?;

        match response {
            Response::Ack { .. } => Ok(()),
            Response::Error { code, message } => {
                anyhow::bail!("Cache data failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Report job completed (extracted)
    pub async fn extracted(
        &mut self,
        job_id: &str,
        summary: &str,
        artifacts: Vec<String>,
    ) -> Result<()> {
        let response = self.request(Request::Extracted {
            job_id: job_id.into(),
            summary: summary.into(),
            artifacts,
        }).await?;

        match response {
            Response::Ack { .. } => Ok(()),
            Response::Error { code, message } => {
                anyhow::bail!("Extracted failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Report job failed (flatlined)
    pub async fn flatlined(
        &mut self,
        job_id: &str,
        error: &str,
        recoverable: bool,
    ) -> Result<()> {
        let response = self.request(Request::Flatlined {
            job_id: job_id.into(),
            error: error.into(),
            recoverable,
        }).await?;

        match response {
            Response::Ack { .. } => Ok(()),
            Response::Error { code, message } => {
                anyhow::bail!("Flatlined failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Get the job board
    pub async fn get_job_board(&mut self) -> Result<Vec<crate::engine::types::JobSummary>> {
        let response = self.request(Request::GetJobBoard).await?;

        match response {
            Response::JobBoard { jobs } => Ok(jobs),
            Response::Error { code, message } => {
                anyhow::bail!("Get job board failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Get active operations
    pub async fn get_operations(&mut self) -> Result<Vec<crate::engine::types::OperationSummary>> {
        let response = self.request(Request::GetOperations).await?;

        match response {
            Response::Operations { operations } => Ok(operations),
            Response::Error { code, message } => {
                anyhow::bail!("Get operations failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Get jobs for the current runner
    pub async fn get_my_jobs(&mut self, runner_id: &str) -> Result<Vec<crate::engine::types::JobSummary>> {
        let response = self.request(Request::GetMyJobs {
            runner_id: runner_id.into(),
        }).await?;

        match response {
            Response::MyJobs { jobs } => Ok(jobs),
            Response::Error { code, message } => {
                anyhow::bail!("Get my jobs failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Get engine status
    pub async fn get_status(&mut self) -> Result<EngineStatus> {
        let response = self.request(Request::GetStatus).await?;

        match response {
            Response::Status {
                runners_online,
                runners_total,
                jobs_queued,
                jobs_running,
                jobs_completed,
                jobs_failed,
                total_nuyen,
            } => Ok(EngineStatus {
                runners_online,
                runners_total,
                jobs_queued,
                jobs_running,
                jobs_completed,
                jobs_failed,
                total_nuyen,
            }),
            Response::Error { code, message } => {
                anyhow::bail!("Get status failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }

    /// Ping the server
    pub async fn ping(&mut self) -> Result<()> {
        let response = self.request(Request::Ping).await?;

        match response {
            Response::Pong => Ok(()),
            Response::Error { code, message } => {
                anyhow::bail!("Ping failed [{}]: {}", code, message)
            }
            _ => anyhow::bail!("Unexpected response"),
        }
    }
}

/// Engine status summary
#[derive(Debug, Clone)]
pub struct EngineStatus {
    pub runners_online: usize,
    pub runners_total: usize,
    pub jobs_queued: usize,
    pub jobs_running: usize,
    pub jobs_completed: usize,
    pub jobs_failed: usize,
    pub total_nuyen: u32,
}

#[cfg(test)]
mod tests {
    use super::*;

    // Client tests require a running server, so we test the types instead

    #[test]
    fn test_engine_status() {
        let status = EngineStatus {
            runners_online: 2,
            runners_total: 5,
            jobs_queued: 10,
            jobs_running: 3,
            jobs_completed: 100,
            jobs_failed: 2,
            total_nuyen: 50000,
        };

        assert_eq!(status.runners_online, 2);
        assert_eq!(status.total_nuyen, 50000);
    }
}
