//! IPC Protocol
//!
//! Defines the request/response protocol for communication between
//! the engine and external CLIs (runners).

use serde::{Deserialize, Serialize};

use crate::engine::types::{JobSummary, OperationSummary};

/// Request from a runner to the engine
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Request {
    /// Runner jacks into the grid
    JackIn {
        callsign: String,
        provider: String,
        capabilities: Vec<String>,
    },
    /// Runner jacks out
    JackOut {
        runner_id: String,
        reason: Option<String>,
    },
    /// Heartbeat to keep connection alive
    Heartbeat {
        runner_id: String,
    },
    /// Request work from the job board
    RequestWork {
        runner_id: String,
    },
    /// Claim a specific job
    ClaimJob {
        runner_id: String,
        job_id: String,
    },
    /// Report progress on a job
    Progress {
        job_id: String,
        percent: u8,
        message: Option<String>,
    },
    /// Cache data (checkpoint)
    CacheData {
        job_id: String,
        step: u32,
        state: serde_json::Value,
        summary: String,
    },
    /// Report job completed (extracted)
    Extracted {
        job_id: String,
        summary: String,
        artifacts: Vec<String>,
    },
    /// Report job failed (flatlined)
    Flatlined {
        job_id: String,
        error: String,
        recoverable: bool,
    },
    /// Get the job board
    GetJobBoard,
    /// Get active operations
    GetOperations,
    /// Get jobs for a runner
    GetMyJobs {
        runner_id: String,
    },
    /// Get engine status
    GetStatus,
    /// Ping (connection test)
    Ping,
}

/// Response from the engine to a runner
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Response {
    /// Runner successfully jacked in
    JackedIn {
        runner_id: String,
        callsign: String,
    },
    /// Acknowledgment of a request
    Ack {
        request_type: String,
    },
    /// Job assigned to runner
    JobAssigned {
        job: JobSummary,
        prompt: String,
    },
    /// No work available
    NoWork,
    /// Job board contents
    JobBoard {
        jobs: Vec<JobSummary>,
    },
    /// Active operations
    Operations {
        operations: Vec<OperationSummary>,
    },
    /// Jobs for a runner
    MyJobs {
        jobs: Vec<JobSummary>,
    },
    /// Engine status
    Status {
        runners_online: usize,
        runners_total: usize,
        jobs_queued: usize,
        jobs_running: usize,
        jobs_completed: usize,
        jobs_failed: usize,
        total_nuyen: u32,
    },
    /// Pong response to ping
    Pong,
    /// Error response
    Error {
        code: String,
        message: String,
    },
}

impl Response {
    /// Create an error response
    pub fn error(code: impl Into<String>, message: impl Into<String>) -> Self {
        Response::Error {
            code: code.into(),
            message: message.into(),
        }
    }

    /// Create an ack response
    pub fn ack(request_type: impl Into<String>) -> Self {
        Response::Ack {
            request_type: request_type.into(),
        }
    }
}

/// A framed message (length-prefixed)
#[derive(Debug)]
pub struct Message {
    pub data: Vec<u8>,
}

impl Message {
    /// Create a new message from data
    pub fn new(data: Vec<u8>) -> Self {
        Self { data }
    }

    /// Encode a request as a message
    pub fn encode_request(request: &Request) -> Result<Self, serde_json::Error> {
        let json = serde_json::to_vec(request)?;
        Ok(Self::new(json))
    }

    /// Encode a response as a message
    pub fn encode_response(response: &Response) -> Result<Self, serde_json::Error> {
        let json = serde_json::to_vec(response)?;
        Ok(Self::new(json))
    }

    /// Decode a message as a request
    pub fn decode_request(&self) -> Result<Request, serde_json::Error> {
        serde_json::from_slice(&self.data)
    }

    /// Decode a message as a response
    pub fn decode_response(&self) -> Result<Response, serde_json::Error> {
        serde_json::from_slice(&self.data)
    }

    /// Get the message as bytes with length prefix
    pub fn to_framed(&self) -> Vec<u8> {
        let len = self.data.len() as u32;
        let mut framed = Vec::with_capacity(4 + self.data.len());
        framed.extend_from_slice(&len.to_be_bytes());
        framed.extend_from_slice(&self.data);
        framed
    }

    /// Parse a framed message from bytes
    /// Returns (message, bytes_consumed) or None if not enough data
    pub fn from_framed(data: &[u8]) -> Option<(Self, usize)> {
        if data.len() < 4 {
            return None;
        }

        let len = u32::from_be_bytes([data[0], data[1], data[2], data[3]]) as usize;

        if data.len() < 4 + len {
            return None;
        }

        let message_data = data[4..4 + len].to_vec();
        Some((Self::new(message_data), 4 + len))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_request_serialization() {
        let request = Request::JackIn {
            callsign: "RAZOR".into(),
            provider: "claude".into(),
            capabilities: vec!["rust".into()],
        };

        let json = serde_json::to_string(&request).unwrap();
        assert!(json.contains("jack_in"));
        assert!(json.contains("RAZOR"));

        let decoded: Request = serde_json::from_str(&json).unwrap();
        match decoded {
            Request::JackIn { callsign, .. } => assert_eq!(callsign, "RAZOR"),
            _ => panic!("Wrong variant"),
        }
    }

    #[test]
    fn test_response_serialization() {
        let response = Response::JackedIn {
            runner_id: "runner-123".into(),
            callsign: "GHOST".into(),
        };

        let json = serde_json::to_string(&response).unwrap();
        assert!(json.contains("jacked_in"));

        let decoded: Response = serde_json::from_str(&json).unwrap();
        match decoded {
            Response::JackedIn { callsign, .. } => assert_eq!(callsign, "GHOST"),
            _ => panic!("Wrong variant"),
        }
    }

    #[test]
    fn test_message_framing() {
        let request = Request::Ping;
        let message = Message::encode_request(&request).unwrap();
        let framed = message.to_framed();

        let (decoded, consumed) = Message::from_framed(&framed).unwrap();
        assert_eq!(consumed, framed.len());

        let decoded_request = decoded.decode_request().unwrap();
        assert!(matches!(decoded_request, Request::Ping));
    }

    #[test]
    fn test_partial_frame() {
        let request = Request::Ping;
        let message = Message::encode_request(&request).unwrap();
        let framed = message.to_framed();

        // Not enough data
        assert!(Message::from_framed(&framed[..2]).is_none());
        assert!(Message::from_framed(&framed[..4]).is_none());

        // Full message works
        assert!(Message::from_framed(&framed).is_some());
    }
}
