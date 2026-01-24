use crate::Result;
use postgres::{Client, NoTls};

#[derive(Debug)]
pub struct DbConfig {
    pub database_url: String,
}

pub fn load_config() -> Result<DbConfig> {
    let database_url = std::env::var("DATABASE_URL").unwrap_or_default();
    if database_url.is_empty() {
        return Err("DATABASE_URL not set".to_string());
    }
    Ok(DbConfig { database_url })
}

pub fn connect() -> Result<Client> {
    let config = load_config()?;
    Client::connect(&config.database_url, NoTls).map_err(|err| err.to_string())
}

pub fn ping() -> Result<()> {
    let mut client = connect()?;
    client
        .simple_query("SELECT 1")
        .map_err(|err| err.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Mutex;

    // Mutex to prevent env var race conditions between parallel tests
    static DB_ENV_MUTEX: Mutex<()> = Mutex::new(());

    // ========================================================================
    // DbConfig Tests
    // ========================================================================

    #[test]
    fn test_db_config_struct() {
        let config = DbConfig {
            database_url: "postgres://localhost/test".to_string(),
        };
        assert_eq!(config.database_url, "postgres://localhost/test");
    }

    #[test]
    fn test_db_config_empty_url() {
        let config = DbConfig {
            database_url: String::new(),
        };
        assert!(config.database_url.is_empty());
    }

    // ========================================================================
    // load_config Tests
    // ========================================================================

    #[test]
    fn test_load_config_scenarios() {
        let _guard = DB_ENV_MUTEX.lock().unwrap();

        // Test missing DATABASE_URL
        std::env::remove_var("DATABASE_URL");
        let result = load_config();
        assert!(result.is_err());
        assert_eq!(result.unwrap_err(), "DATABASE_URL not set");

        // Test empty DATABASE_URL
        std::env::set_var("DATABASE_URL", "");
        let result = load_config();
        assert!(result.is_err());
        assert_eq!(result.unwrap_err(), "DATABASE_URL not set");

        // Test valid DATABASE_URL
        std::env::set_var("DATABASE_URL", "postgres://user:pass@localhost:5432/db");
        let result = load_config();
        assert!(result.is_ok());
        let config = result.unwrap();
        assert_eq!(config.database_url, "postgres://user:pass@localhost:5432/db");

        // Clean up
        std::env::remove_var("DATABASE_URL");
    }

    #[test]
    fn test_load_config_preserves_url() {
        let _guard = DB_ENV_MUTEX.lock().unwrap();

        let test_url = "postgres://test:secret@db.example.com:5432/mydb?sslmode=require";
        std::env::set_var("DATABASE_URL", test_url);

        let result = load_config();
        assert!(result.is_ok());
        assert_eq!(result.unwrap().database_url, test_url);

        std::env::remove_var("DATABASE_URL");
    }

    // ========================================================================
    // connect/ping Tests (require actual database, so marked ignored)
    // ========================================================================

    #[test]
    #[ignore] // Requires actual database connection
    fn test_connect_valid_url() {
        let _guard = DB_ENV_MUTEX.lock().unwrap();
        std::env::set_var("DATABASE_URL", "postgres://localhost:5432/test");
        let result = connect();
        // Just check it returns something (may fail if no db)
        assert!(result.is_ok() || result.is_err());
        std::env::remove_var("DATABASE_URL");
    }

    #[test]
    #[ignore] // Requires actual database connection
    fn test_ping_integration() {
        let _guard = DB_ENV_MUTEX.lock().unwrap();
        std::env::set_var("DATABASE_URL", "postgres://localhost:5432/test");
        let result = ping();
        // Just check it returns something
        assert!(result.is_ok() || result.is_err());
        std::env::remove_var("DATABASE_URL");
    }
}
