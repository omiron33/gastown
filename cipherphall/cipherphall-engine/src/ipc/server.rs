//! IPC Server
//!
//! Unix socket server for external CLIs to connect and work.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use anyhow::{Context, Result};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{UnixListener, UnixStream};
use tokio::sync::{mpsc, RwLock};

use super::protocol::{Message, Request, Response};
use super::handler::RequestHandler;

/// Connection from a runner
#[allow(dead_code)]
struct Connection {
    id: String,
    runner_id: Option<String>,
    stream: UnixStream,
}

/// IPC Server for external CLI connections
pub struct IpcServer {
    /// Socket path
    socket_path: PathBuf,
    /// Request handler
    handler: Arc<RequestHandler>,
    /// Active connections
    connections: Arc<RwLock<HashMap<String, mpsc::Sender<Response>>>>,
    /// Shutdown signal
    shutdown: Arc<RwLock<bool>>,
}

impl IpcServer {
    /// Create a new IPC server
    pub fn new(socket_path: PathBuf, handler: RequestHandler) -> Self {
        Self {
            socket_path,
            handler: Arc::new(handler),
            connections: Arc::new(RwLock::new(HashMap::new())),
            shutdown: Arc::new(RwLock::new(false)),
        }
    }

    /// Get the socket path
    pub fn socket_path(&self) -> &Path {
        &self.socket_path
    }

    /// Start the server
    pub async fn run(&self) -> Result<()> {
        // Remove existing socket if present
        if self.socket_path.exists() {
            std::fs::remove_file(&self.socket_path)
                .with_context(|| format!("Failed to remove existing socket: {:?}", self.socket_path))?;
        }

        // Ensure parent directory exists
        if let Some(parent) = self.socket_path.parent() {
            std::fs::create_dir_all(parent)
                .with_context(|| format!("Failed to create socket directory: {:?}", parent))?;
        }

        // Bind to socket
        let listener = UnixListener::bind(&self.socket_path)
            .with_context(|| format!("Failed to bind to socket: {:?}", self.socket_path))?;

        tracing::info!("IPC server listening on {:?}", self.socket_path);

        // Accept connections
        loop {
            if *self.shutdown.read().await {
                break;
            }

            tokio::select! {
                result = listener.accept() => {
                    match result {
                        Ok((stream, _addr)) => {
                            let conn_id = uuid::Uuid::new_v4().to_string();
                            let handler = self.handler.clone();
                            let connections = self.connections.clone();

                            tokio::spawn(async move {
                                if let Err(e) = handle_connection(conn_id, stream, handler, connections).await {
                                    tracing::error!("Connection error: {}", e);
                                }
                            });
                        }
                        Err(e) => {
                            tracing::error!("Accept error: {}", e);
                        }
                    }
                }
                _ = tokio::time::sleep(tokio::time::Duration::from_millis(100)) => {
                    // Check shutdown periodically
                }
            }
        }

        // Clean up socket
        if self.socket_path.exists() {
            let _ = std::fs::remove_file(&self.socket_path);
        }

        Ok(())
    }

    /// Signal the server to shut down
    pub async fn shutdown(&self) {
        *self.shutdown.write().await = true;
    }

    /// Get the number of active connections
    pub async fn connection_count(&self) -> usize {
        self.connections.read().await.len()
    }

    /// Broadcast a message to all connections
    pub async fn broadcast(&self, response: Response) {
        let connections = self.connections.read().await;
        for (_, tx) in connections.iter() {
            let _ = tx.send(response.clone()).await;
        }
    }
}

/// Handle a single connection
async fn handle_connection(
    conn_id: String,
    mut stream: UnixStream,
    handler: Arc<RequestHandler>,
    connections: Arc<RwLock<HashMap<String, mpsc::Sender<Response>>>>,
) -> Result<()> {
    let (tx, mut rx) = mpsc::channel::<Response>(16);

    // Register connection
    {
        let mut conns = connections.write().await;
        conns.insert(conn_id.clone(), tx);
    }

    let mut buffer = vec![0u8; 65536];
    let mut pending_data = Vec::new();
    let mut runner_id: Option<String> = None;

    loop {
        tokio::select! {
            // Read from socket
            result = stream.read(&mut buffer) => {
                match result {
                    Ok(0) => {
                        // Connection closed
                        break;
                    }
                    Ok(n) => {
                        pending_data.extend_from_slice(&buffer[..n]);

                        // Process complete messages
                        while let Some((message, consumed)) = Message::from_framed(&pending_data) {
                            pending_data = pending_data[consumed..].to_vec();

                            // Decode and handle request
                            match message.decode_request() {
                                Ok(request) => {
                                    // Track runner ID from JackIn
                                    if let Request::JackIn { .. } = &request {
                                        // Will be set after handling
                                    }

                                    let response = handler.handle(request, runner_id.clone()).await;

                                    // Extract runner ID from JackedIn response
                                    if let Response::JackedIn { runner_id: rid, .. } = &response {
                                        runner_id = Some(rid.clone());
                                    }

                                    // Send response
                                    let response_message = Message::encode_response(&response)?;
                                    stream.write_all(&response_message.to_framed()).await?;
                                }
                                Err(e) => {
                                    let error = Response::error("parse_error", format!("Failed to parse request: {}", e));
                                    let response_message = Message::encode_response(&error)?;
                                    stream.write_all(&response_message.to_framed()).await?;
                                }
                            }
                        }
                    }
                    Err(e) => {
                        tracing::error!("Read error: {}", e);
                        break;
                    }
                }
            }

            // Write queued responses
            Some(response) = rx.recv() => {
                let response_message = Message::encode_response(&response)?;
                stream.write_all(&response_message.to_framed()).await?;
            }
        }
    }

    // Clean up
    {
        let mut conns = connections.write().await;
        conns.remove(&conn_id);
    }

    // If runner was jacked in, mark as jacked out
    if let Some(rid) = runner_id {
        let _ = handler.handle(Request::JackOut {
            runner_id: rid,
            reason: Some("Connection closed".into()),
        }, None).await;
    }

    Ok(())
}

impl Drop for IpcServer {
    fn drop(&mut self) {
        // Clean up socket on drop
        if self.socket_path.exists() {
            let _ = std::fs::remove_file(&self.socket_path);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::ledger::Ledger;
    use crate::engine::checkpoint::CheckpointManager;
    use std::sync::Arc;
    use tempfile::TempDir;

    fn create_test_server() -> (IpcServer, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let ledger = Arc::new(Ledger::new(temp_dir.path()).unwrap());
        let checkpoint_manager = Arc::new(CheckpointManager::new(temp_dir.path()).unwrap());

        let handler = RequestHandler::new(ledger, checkpoint_manager, temp_dir.path().to_path_buf());
        let socket_path = temp_dir.path().join("socket");

        (IpcServer::new(socket_path, handler), temp_dir)
    }

    #[test]
    fn test_server_creation() {
        let (server, _temp) = create_test_server();
        assert!(!server.socket_path().exists());
    }
}
