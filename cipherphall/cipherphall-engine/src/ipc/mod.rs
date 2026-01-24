//! Inter-process communication
//!
//! This module handles:
//! - Unix socket server for external CLI connections
//! - Request/Response protocol
//! - Client library for external CLIs to connect

pub mod protocol;
pub mod server;
pub mod handler;
pub mod client;

pub use protocol::{Request, Response, Message};
pub use server::IpcServer;
pub use handler::RequestHandler;
pub use client::{IpcClient, EngineStatus};
