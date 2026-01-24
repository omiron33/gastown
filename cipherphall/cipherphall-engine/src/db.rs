//! Database connection for persistent storage
//!
//! Provides connection to the shared omi-db PostgreSQL database.
//! Used for telemetry persistence with graceful fallback to JSON file.

use std::env;

use postgres::{Client, NoTls};

/// Try to connect to the database
///
/// Returns None if DATABASE_URL is not set or connection fails.
/// This allows graceful fallback to file-based storage.
pub fn try_connect() -> Option<Client> {
    let database_url = env::var("DATABASE_URL").ok()?;
    if database_url.is_empty() {
        return None;
    }
    Client::connect(&database_url, NoTls).ok()
}

/// Check if database is available
pub fn is_available() -> bool {
    try_connect().is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_try_connect_no_env() {
        // Remove DATABASE_URL if set
        env::remove_var("DATABASE_URL");
        assert!(try_connect().is_none());
    }

    #[test]
    fn test_try_connect_empty_env() {
        env::set_var("DATABASE_URL", "");
        assert!(try_connect().is_none());
        env::remove_var("DATABASE_URL");
    }
}
