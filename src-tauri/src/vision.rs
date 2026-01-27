//! Vision and Screen Analysis Module
//! Provides OCR, vision AI analysis, and screen share detection

use base64::Engine;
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

/// OCR text extraction result
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OcrResult {
    pub text: String,
    pub confidence: f32,
    pub regions: Vec<TextRegion>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TextRegion {
    pub text: String,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

/// Extract text from image using OCR
/// Currently uses local processing - can be extended with Tesseract
#[tauri::command]
pub async fn ocr_extract_text(image_base64: String) -> Result<String, String> {
    // Validate base64 input
    if image_base64.is_empty() {
        return Err("Empty image data".to_string());
    }

    // Decode base64 to verify it's valid image data
    let _image_data = base64::engine::general_purpose::STANDARD
        .decode(&image_base64)
        .map_err(|e| format!("Invalid base64 image: {}", e))?;

    // For now, return a placeholder - in production, integrate with:
    // 1. Tesseract OCR (tesseract-rs crate)
    // 2. Windows OCR API (windows crate)
    // 3. macOS Vision framework (via objc bindings)
    
    // The actual OCR will be done by the frontend using:
    // - Tesseract.js for cross-platform OCR
    // - Or by calling Ollama with vision model
    
    Ok(String::new())
}

/// Analyze screen capture with vision AI model
/// Uses local Ollama with LLaVA or similar vision model
#[tauri::command]
pub async fn analyze_screen_with_vision(
    image_base64: String,
    prompt: String,
) -> Result<String, String> {
    // Validate inputs
    if image_base64.is_empty() {
        return Err("Empty image data".to_string());
    }

    // Build the request to Ollama with vision model
    let client = reqwest::Client::new();
    
    // Try local Ollama first
    let ollama_url = std::env::var("OLLAMA_HOST")
        .unwrap_or_else(|_| "http://localhost:11434".to_string());

    let request_body = serde_json::json!({
        "model": "llava:7b",
        "prompt": prompt,
        "images": [image_base64],
        "stream": false,
        "options": {
            "temperature": 0.2,
            "num_predict": 500
        }
    });

    let response = client
        .post(format!("{}/api/generate", ollama_url))
        .json(&request_body)
        .timeout(std::time::Duration::from_secs(30))
        .send()
        .await
        .map_err(|e| format!("Failed to call vision model: {}", e))?;

    if !response.status().is_success() {
        return Err(format!(
            "Vision model returned error: {}",
            response.status()
        ));
    }

    let result: serde_json::Value = response
        .json()
        .await
        .map_err(|e| format!("Failed to parse vision response: {}", e))?;

    let analysis = result["response"]
        .as_str()
        .unwrap_or("Unable to analyze image")
        .to_string();

    Ok(analysis)
}

/// Detect if screen is being shared
/// Platform-specific implementation
#[tauri::command]
pub async fn detect_screen_share(app: tauri::AppHandle) -> Result<bool, String> {
    let is_sharing = detect_screen_share_platform();
    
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

// Platform-specific screen share detection

#[cfg(target_os = "windows")]
fn detect_screen_share_platform() -> bool {
    // On Windows, check for common screen sharing processes
    // This is a heuristic approach - more robust detection requires
    // hooking into the Desktop Duplication API or checking
    // for screen capture handles
    
    use std::process::Command;
    
    let sharing_processes = [
        "zoom.exe",
        "teams.exe", 
        "slack.exe",
        "discord.exe",
        "webex.exe",
        "gotomeeting.exe",
        "obs64.exe",
        "obs32.exe",
        "streamlabs obs.exe",
    ];
    
    // Check if any screen sharing application is running with active capture
    // This is a simplified check - a more robust solution would use Windows APIs
    if let Ok(output) = Command::new("tasklist")
        .args(["/FO", "CSV", "/NH"])
        .output()
    {
        let processes = String::from_utf8_lossy(&output.stdout).to_lowercase();
        for proc in sharing_processes.iter() {
            if processes.contains(proc) {
                // Process is running, could be sharing
                // More sophisticated check would verify if capture is active
                return false; // Don't assume sharing just because app is running
            }
        }
    }
    
    false
}

#[cfg(target_os = "macos")]
fn detect_screen_share_platform() -> bool {
    // On macOS, check for screen recording/capture permission usage
    // The CGPreflightScreenCaptureAccess API can help detect this
    
    use std::process::Command;
    
    // Check for common screen sharing processes
    let sharing_processes = [
        "zoom.us",
        "Microsoft Teams",
        "Slack",
        "Discord",
        "Webex",
        "GoToMeeting",
        "OBS",
    ];
    
    if let Ok(output) = Command::new("ps")
        .args(["aux"])
        .output()
    {
        let processes = String::from_utf8_lossy(&output.stdout);
        for proc in sharing_processes.iter() {
            if processes.contains(proc) {
                // Could add more sophisticated detection here
                return false;
            }
        }
    }
    
    false
}

#[cfg(target_os = "linux")]
fn detect_screen_share_platform() -> bool {
    // On Linux, check for PipeWire/PulseAudio screen sharing
    // or common screen sharing applications
    
    use std::process::Command;
    
    let sharing_processes = [
        "zoom",
        "teams",
        "slack",
        "discord",
        "obs",
    ];
    
    if let Ok(output) = Command::new("ps")
        .args(["aux"])
        .output()
    {
        let processes = String::from_utf8_lossy(&output.stdout);
        for proc in sharing_processes.iter() {
            if processes.contains(proc) {
                return false;
            }
        }
    }
    
    false
}

#[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
fn detect_screen_share_platform() -> bool {
    false
}

/// Start continuous screen share monitoring
#[tauri::command]
pub async fn start_screen_share_monitoring(
    app: tauri::AppHandle,
    interval_ms: u64,
) -> Result<(), String> {
    let app_handle = app.clone();
    
    tauri::async_runtime::spawn(async move {
        let mut interval = tokio::time::interval(
            tokio::time::Duration::from_millis(interval_ms.max(1000))
        );
        
        loop {
            interval.tick().await;
            
            let is_sharing = detect_screen_share_platform();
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
        (r"(?i)write\s+(?:a|an)?\s*(?:function|method|algorithm)", "coding"),
        (r"(?i)design\s+(?:a|an)?\s*(?:system|service|platform)", "system-design"),
        (r"(?i)tell\s+me\s+about\s+(?:a\s+time|yourself)", "behavioral"),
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
                result.suggestions.push("Consider time and space complexity".to_string());
                result.suggestions.push("Start with brute force, then optimize".to_string());
            }
            "system-design" => {
                result.suggestions.push("Clarify requirements and constraints first".to_string());
                result.suggestions.push("Consider scalability from the start".to_string());
            }
            "behavioral" => {
                result.suggestions.push("Use the STAR method".to_string());
                result.suggestions.push("Be specific with examples".to_string());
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
