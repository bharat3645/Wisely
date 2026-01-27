// Utility functions for error handling and common operations

use std::sync::{Mutex, MutexGuard, PoisonError};
use tauri::{AppHandle, Manager};
use tauri_plugin_machine_uid::MachineUidExt;

/// Sanitizes error messages by removing sensitive URL information
/// This prevents leaking API endpoints or credentials in error messages
pub fn sanitize_error_message(error: impl std::fmt::Display, context: &str) -> String {
    let error_msg = error.to_string();

    // Remove URL information from error messages
    let base_error = error_msg.split(" for url (").next().unwrap_or(&error_msg);

    format!("{}: {}", context, base_error)
}

/// Safely locks a mutex, recovering from poisoned state if necessary
/// This pattern was repeated 7+ times in the codebase
pub fn safe_lock<T>(mutex: &Mutex<T>) -> MutexGuard<T> {
    match mutex.lock() {
        Ok(guard) => guard,
        Err(poisoned) => {
            tracing::warn!("Mutex was poisoned, recovering from poisoned state");
            poisoned.into_inner()
        }
    }
}

/// Safely gets the machine ID with proper error handling
/// Replaces multiple .unwrap() calls throughout the codebase
pub fn get_machine_id(app: &AppHandle) -> Result<String, String> {
    app.machine_uid()
        .get_machine_uid()
        .ok()
        .and_then(|uid| uid.id)
        .ok_or_else(|| "Failed to get machine ID".to_string())
}

/// Safely gets a webview window with proper error handling
pub fn get_main_window(app: &AppHandle) -> Result<tauri::WebviewWindow, String> {
    app.get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())
}

/// Checks if running in development mode
#[inline]
pub fn is_dev_mode() -> bool {
    cfg!(debug_assertions)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sanitize_error_message() {
        let error = "Network error for url (https://api.example.com/secret)";
        let result = sanitize_error_message(error, "API Request");
        assert_eq!(result, "API Request: Network error");
        assert!(!result.contains("https://"));
    }

    #[test]
    fn test_sanitize_error_message_without_url() {
        let error = "Simple error message";
        let result = sanitize_error_message(error, "Test");
        assert_eq!(result, "Test: Simple error message");
    }

    #[test]
    fn test_is_dev_mode() {
        // This will be true in debug builds, false in release
        #[cfg(debug_assertions)]
        assert!(is_dev_mode());

        #[cfg(not(debug_assertions))]
        assert!(!is_dev_mode());
    }
}
