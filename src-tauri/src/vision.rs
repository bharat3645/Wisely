//! Vision and Screen Analysis Module
//! Provides OCR, vision AI analysis, and screen share detection

// unused import removed

use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::Emitter;

/// Screen share detection state
pub struct ScreenShareState {
    pub is_sharing: Arc<AtomicBool>,
    pub auto_hide_enabled: Arc<AtomicBool>,
}

impl Default for ScreenShareState {
    fn default() -> Self {
        Self {
            is_sharing: Arc::new(AtomicBool::new(false)),
            auto_hide_enabled: Arc::new(AtomicBool::new(true)),
        }
    }
}

/// Vision analysis result
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VisionAnalysisResult {
    pub context: String,
    pub detected_code: Vec<DetectedCode>,
    pub detected_questions: Vec<DetectedQuestion>,
    pub suggestions: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetectedCode {
    pub code: String,
    pub language: String,
    pub has_errors: bool,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetectedQuestion {
    pub text: String,
    pub question_type: String, // "coding", "system-design", "behavioral"
    pub difficulty: Option<String>,
    pub pattern: Option<String>,
}

// commands removed

/// Detect if screen is being shared
/// Platform-specific implementation
#[tauri::command]
pub async fn detect_screen_share(app: tauri::AppHandle) -> Result<bool, String> {
    let is_sharing = crate::screen_share_detector::is_screen_sharing();

    // Update state
    let state = app.state::<ScreenShareState>();
    state.is_sharing.store(is_sharing, Ordering::SeqCst);

    // If sharing detected and auto-hide is enabled, hide the window
    if is_sharing && state.auto_hide_enabled.load(Ordering::SeqCst) {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.hide();
        }
    }

    Ok(is_sharing)
}

/// Enable/disable auto-hide on screen share detection
#[tauri::command]
pub fn set_auto_hide_on_share(app: tauri::AppHandle, enabled: bool) -> Result<(), String> {
    let state = app.state::<ScreenShareState>();
    state.auto_hide_enabled.store(enabled, Ordering::SeqCst);
    Ok(())
}

/// Get current screen share status
#[tauri::command]
pub fn get_screen_share_status(app: tauri::AppHandle) -> Result<bool, String> {
    let state = app.state::<ScreenShareState>();
    Ok(state.is_sharing.load(Ordering::SeqCst))
}

// Duplicate platform logic removed - delegating to screen_share_detector module

/// Start continuous screen share monitoring
#[tauri::command]
pub async fn start_screen_share_monitoring(
    app: tauri::AppHandle,
    interval_ms: u64,
) -> Result<(), String> {
    let app_handle = app.clone();

    tauri::async_runtime::spawn(async move {
        let mut interval =
            tokio::time::interval(tokio::time::Duration::from_millis(interval_ms.max(1000)));

        loop {
            interval.tick().await;

            let is_sharing = crate::screen_share_detector::is_screen_sharing();
            let state = app_handle.state::<ScreenShareState>();
            let was_sharing = state.is_sharing.swap(is_sharing, Ordering::SeqCst);

            // State changed
            if is_sharing != was_sharing {
                if is_sharing && state.auto_hide_enabled.load(Ordering::SeqCst) {
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.hide();
                    }
                } else if !is_sharing {
                    // Show window again when sharing stops
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.show();
                    }
                }

                // Emit event for UI to react
                if let Some(window) = app_handle.get_webview_window("main") {
                    let _ = window.emit("screen-share-changed", is_sharing);
                }
            }
        }
    });

    Ok(())
}

use tauri::Manager;

/// Quick analyze for pattern detection (no AI, just regex)
#[tauri::command]
pub fn quick_analyze_text(text: String) -> Result<VisionAnalysisResult, String> {
    let mut result = VisionAnalysisResult {
        context: String::new(),
        detected_code: Vec::new(),
        detected_questions: Vec::new(),
        suggestions: Vec::new(),
    };

    // Detect code blocks
    let code_patterns = [
        (r"def\s+\w+\s*\(", "python"),
        (r"function\s+\w+\s*\(", "javascript"),
        (r"fn\s+\w+\s*\(", "rust"),
        (r"public\s+(?:static\s+)?(?:void|int|String)", "java"),
        (r"class\s+\w+", "oop"),
    ];

    for (pattern, lang) in code_patterns.iter() {
        if regex::Regex::new(pattern)
            .map(|re| re.is_match(&text))
            .unwrap_or(false)
        {
            result.context = format!("Detected {} code", lang);
            break;
        }
    }

    // Detect question patterns
    let question_patterns = [
        (
            r"(?i)write\s+(?:a|an)?\s*(?:function|method|algorithm)",
            "coding",
        ),
        (
            r"(?i)design\s+(?:a|an)?\s*(?:system|service|platform)",
            "system-design",
        ),
        (
            r"(?i)tell\s+me\s+about\s+(?:a\s+time|yourself)",
            "behavioral",
        ),
        (r"(?i)two\s*sum|three\s*sum", "coding"),
        (r"(?i)binary\s*search|bfs|dfs", "coding"),
        (r"(?i)dynamic\s*programming", "coding"),
    ];

    for (pattern, q_type) in question_patterns.iter() {
        if let Ok(re) = regex::Regex::new(pattern) {
            if let Some(m) = re.find(&text) {
                result.detected_questions.push(DetectedQuestion {
                    text: m.as_str().to_string(),
                    question_type: q_type.to_string(),
                    difficulty: None,
                    pattern: None,
                });
            }
        }
    }

    // Generate suggestions based on detected patterns
    if !result.detected_questions.is_empty() {
        let q = &result.detected_questions[0];
        match q.question_type.as_str() {
            "coding" => {
                result
                    .suggestions
                    .push("Consider time and space complexity".to_string());
                result
                    .suggestions
                    .push("Start with brute force, then optimize".to_string());
            }
            "system-design" => {
                result
                    .suggestions
                    .push("Clarify requirements and constraints first".to_string());
                result
                    .suggestions
                    .push("Consider scalability from the start".to_string());
            }
            "behavioral" => {
                result.suggestions.push("Use the STAR method".to_string());
                result
                    .suggestions
                    .push("Be specific with examples".to_string());
            }
            _ => {}
        }
    }

    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_quick_analyze_coding() {
        let text = "Write a function to find the two sum of an array";
        let result = quick_analyze_text(text.to_string()).unwrap();
        assert!(!result.detected_questions.is_empty());
        assert_eq!(result.detected_questions[0].question_type, "coding");
    }

    #[test]
    fn test_quick_analyze_system_design() {
        let text = "Design a system for a URL shortener";
        let result = quick_analyze_text(text.to_string()).unwrap();
        assert!(!result.detected_questions.is_empty());
        assert_eq!(result.detected_questions[0].question_type, "system-design");
    }
}
