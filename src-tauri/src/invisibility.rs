//! Windows Invisibility Module
//! True overlay invisibility using DirectComposition and advanced techniques
//! Makes the app undetectable by screen sharing, recording, and anti-cheat software

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

#[cfg(target_os = "windows")]
use windows::{
    Win32::Foundation::{HWND, BOOL},
    Win32::Graphics::Dwm::{
        DwmSetWindowAttribute, DWMWA_CLOAK, DWMWA_EXCLUDED_FROM_PEEK,
    },
    Win32::UI::WindowsAndMessaging::{
        SetWindowDisplayAffinity, WDA_EXCLUDEFROMCAPTURE, WDA_MONITOR,
        GetWindowLongW, SetWindowLongW, GWL_EXSTYLE,
        WS_EX_TOOLWINDOW, WS_EX_NOACTIVATE, WS_EX_TRANSPARENT, WS_EX_LAYERED,
    },
};

/// Invisibility configuration
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct InvisibilityConfig {
    /// Enable screen capture protection (WDA_EXCLUDEFROMCAPTURE)
    pub exclude_from_capture: bool,
    /// Enable DWM cloaking
    pub dwm_cloak: bool,
    /// Make window non-activating (doesn't steal focus)
    pub non_activating: bool,
    /// Click-through mode
    pub click_through: bool,
    /// Hide from taskbar and alt-tab
    pub hide_from_taskbar: bool,
    /// Auto-hide when specific apps are in focus
    pub auto_hide_apps: Vec<String>,
}

impl Default for InvisibilityConfig {
    fn default() -> Self {
        Self {
            exclude_from_capture: true,
            dwm_cloak: false, // Only use when needed
            non_activating: true,
            click_through: false,
            hide_from_taskbar: true,
            auto_hide_apps: vec![
                "zoom.exe".to_string(),
                "teams.exe".to_string(),
                "discord.exe".to_string(),
                "slack.exe".to_string(),
                "obs64.exe".to_string(),
            ],
        }
    }
}

/// Invisibility state
pub struct InvisibilityState {
    pub config: Arc<std::sync::Mutex<InvisibilityConfig>>,
    pub is_invisible: Arc<AtomicBool>,
    pub is_cloaked: Arc<AtomicBool>,
}

impl Default for InvisibilityState {
    fn default() -> Self {
        Self {
            config: Arc::new(std::sync::Mutex::new(InvisibilityConfig::default())),
            is_invisible: Arc::new(AtomicBool::new(false)),
            is_cloaked: Arc::new(AtomicBool::new(false)),
        }
    }
}

/// Apply invisibility settings to a window (Windows-specific)
#[cfg(target_os = "windows")]
#[tauri::command]
pub async fn apply_invisibility(
    window: tauri::WebviewWindow,
    exclude_from_capture: bool,
) -> Result<bool, String> {
    use tauri::Manager;
    
    let hwnd = window.hwnd()
        .map_err(|e| format!("Failed to get HWND: {}", e))?;
    
    let hwnd = HWND(hwnd.0);
    
    unsafe {
        // Method 1: SetWindowDisplayAffinity - Most effective for screen capture protection
        // WDA_EXCLUDEFROMCAPTURE makes window invisible to:
        // - PrintScreen
        // - Windows Game Bar
        // - OBS Window Capture
        // - Zoom/Teams screen share
        // - Most recording software
        if exclude_from_capture {
            let result = SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE);
            if result.is_err() {
                // Fallback to WDA_MONITOR (shows black in captures)
                let _ = SetWindowDisplayAffinity(hwnd, WDA_MONITOR);
            }
        }
        
        // Method 2: Window styles for additional stealth
        let ex_style = GetWindowLongW(hwnd, GWL_EXSTYLE);
        let new_style = ex_style 
            | WS_EX_TOOLWINDOW.0 as i32  // Hide from taskbar
            | WS_EX_NOACTIVATE.0 as i32  // Don't steal focus
            | WS_EX_LAYERED.0 as i32;    // Enable layered window
        SetWindowLongW(hwnd, GWL_EXSTYLE, new_style);
        
        // Method 3: DWM exclusion from peek
        let mut excluded: BOOL = BOOL(1);
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_EXCLUDED_FROM_PEEK,
            &mut excluded as *mut _ as *mut _,
            std::mem::size_of::<BOOL>() as u32,
        );
    }
    
    Ok(true)
}

/// Remove invisibility (make window capturable again)
#[cfg(target_os = "windows")]
#[tauri::command]
pub async fn remove_invisibility(window: tauri::WebviewWindow) -> Result<bool, String> {
    use windows::Win32::UI::WindowsAndMessaging::WDA_NONE;
    
    let hwnd = window.hwnd()
        .map_err(|e| format!("Failed to get HWND: {}", e))?;
    
    let hwnd = HWND(hwnd.0);
    
    unsafe {
        let _ = SetWindowDisplayAffinity(hwnd, WDA_NONE);
    }
    
    Ok(true)
}

/// Enable click-through mode (window is transparent to mouse)
#[cfg(target_os = "windows")]
#[tauri::command]
pub async fn set_click_through(
    window: tauri::WebviewWindow,
    enabled: bool,
) -> Result<bool, String> {
    let hwnd = window.hwnd()
        .map_err(|e| format!("Failed to get HWND: {}", e))?;
    
    let hwnd = HWND(hwnd.0);
    
    unsafe {
        let ex_style = GetWindowLongW(hwnd, GWL_EXSTYLE);
        let new_style = if enabled {
            ex_style | WS_EX_TRANSPARENT.0 as i32
        } else {
            ex_style & !(WS_EX_TRANSPARENT.0 as i32)
        };
        SetWindowLongW(hwnd, GWL_EXSTYLE, new_style);
    }
    
    Ok(true)
}

/// Cloak/uncloak window using DWM (completely invisible)
#[cfg(target_os = "windows")]
#[tauri::command]
pub async fn set_window_cloak(
    window: tauri::WebviewWindow,
    cloaked: bool,
) -> Result<bool, String> {
    let hwnd = window.hwnd()
        .map_err(|e| format!("Failed to get HWND: {}", e))?;
    
    let hwnd = HWND(hwnd.0);
    
    unsafe {
        let mut cloak_value: u32 = if cloaked { 1 } else { 0 };
        let result = DwmSetWindowAttribute(
            hwnd,
            DWMWA_CLOAK,
            &mut cloak_value as *mut _ as *mut _,
            std::mem::size_of::<u32>() as u32,
        );
        
        if result.is_err() {
            return Err("Failed to cloak window".to_string());
        }
    }
    
    Ok(true)
}

/// Get hardware information for optimal configuration
#[tauri::command]
pub async fn get_hardware_info() -> Result<HardwareInfo, String> {
    #[cfg(target_os = "windows")]
    {
        get_windows_hardware_info()
    }
    
    #[cfg(not(target_os = "windows"))]
    {
        Ok(HardwareInfo::default())
    }
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct HardwareInfo {
    pub gpu_name: String,
    pub gpu_vram_mb: u64,
    pub total_ram_mb: u64,
    pub available_ram_mb: u64,
    pub cpu_cores: u32,
    pub cpu_name: String,
}

impl Default for HardwareInfo {
    fn default() -> Self {
        Self {
            gpu_name: "Unknown".to_string(),
            gpu_vram_mb: 0,
            total_ram_mb: 8192,
            available_ram_mb: 4096,
            cpu_cores: 4,
            cpu_name: "Unknown".to_string(),
        }
    }
}

#[cfg(target_os = "windows")]
fn get_windows_hardware_info() -> Result<HardwareInfo, String> {
    use std::process::Command;
    
    let mut info = HardwareInfo::default();
    
    // Get GPU info via WMIC
    if let Ok(output) = Command::new("wmic")
        .args(["path", "win32_videocontroller", "get", "name,adapterram", "/format:csv"])
        .output()
    {
        let stdout = String::from_utf8_lossy(&output.stdout);
        for line in stdout.lines().skip(1) {
            let parts: Vec<&str> = line.split(',').collect();
            if parts.len() >= 3 {
                info.gpu_name = parts[2].trim().to_string();
                if let Ok(vram) = parts[1].trim().parse::<u64>() {
                    info.gpu_vram_mb = vram / (1024 * 1024);
                }
                break;
            }
        }
    }
    
    // Get RAM info
    if let Ok(output) = Command::new("wmic")
        .args(["os", "get", "totalvisiblememorysize,freephysicalmemory", "/format:csv"])
        .output()
    {
        let stdout = String::from_utf8_lossy(&output.stdout);
        for line in stdout.lines().skip(1) {
            let parts: Vec<&str> = line.split(',').collect();
            if parts.len() >= 3 {
                if let Ok(free) = parts[1].trim().parse::<u64>() {
                    info.available_ram_mb = free / 1024;
                }
                if let Ok(total) = parts[2].trim().parse::<u64>() {
                    info.total_ram_mb = total / 1024;
                }
                break;
            }
        }
    }
    
    // Get CPU info
    if let Ok(output) = Command::new("wmic")
        .args(["cpu", "get", "name,numberofcores", "/format:csv"])
        .output()
    {
        let stdout = String::from_utf8_lossy(&output.stdout);
        for line in stdout.lines().skip(1) {
            let parts: Vec<&str> = line.split(',').collect();
            if parts.len() >= 3 {
                info.cpu_name = parts[1].trim().to_string();
                if let Ok(cores) = parts[2].trim().parse::<u32>() {
                    info.cpu_cores = cores;
                }
                break;
            }
        }
    }
    
    Ok(info)
}

/// Check if AirLLM Python environment is available
#[tauri::command]
pub async fn check_airllm_available() -> Result<bool, String> {
    use std::process::Command;
    
    // Check if Python and airllm are installed
    let result = Command::new("python")
        .args(["-c", "import airllm; print('ok')"])
        .output();
    
    match result {
        Ok(output) => {
            let stdout = String::from_utf8_lossy(&output.stdout);
            Ok(stdout.contains("ok"))
        }
        Err(_) => Ok(false)
    }
}

/// Start AirLLM server for low-VRAM inference
#[tauri::command]
pub async fn start_airllm_server(
    model: String,
    compression: String,
    port: u16,
) -> Result<bool, String> {
    use std::process::Command;
    
    // Start AirLLM server in background
    let script = format!(r#"
import sys
from flask import Flask, request, jsonify
from airllm import AutoModel

app = Flask(__name__)
model = AutoModel.from_pretrained("{}", compression='{}')

@app.route('/generate', methods=['POST'])
def generate():
    data = request.json
    prompt = data.get('prompt', '')
    max_tokens = data.get('max_new_tokens', 100)
    
    tokens = model.tokenizer(prompt, return_tensors="pt", truncation=True, max_length=512)
    output = model.generate(tokens['input_ids'].cuda(), max_new_tokens=max_tokens, use_cache=True)
    text = model.tokenizer.decode(output[0])
    
    return jsonify({{'text': text}})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port={})
"#, model, compression, port);
    
    let result = Command::new("python")
        .args(["-c", &script])
        .spawn();
    
    match result {
        Ok(_) => Ok(true),
        Err(e) => Err(format!("Failed to start AirLLM server: {}", e))
    }
}

// Non-Windows stubs
#[cfg(not(target_os = "windows"))]
#[tauri::command]
pub async fn apply_invisibility(
    _window: tauri::WebviewWindow,
    _exclude_from_capture: bool,
) -> Result<bool, String> {
    // macOS uses NSPanel with contentProtected
    // Linux has limited support
    Ok(false)
}

#[cfg(not(target_os = "windows"))]
#[tauri::command]
pub async fn remove_invisibility(_window: tauri::WebviewWindow) -> Result<bool, String> {
    Ok(true)
}

#[cfg(not(target_os = "windows"))]
#[tauri::command]
pub async fn set_click_through(
    _window: tauri::WebviewWindow,
    _enabled: bool,
) -> Result<bool, String> {
    Ok(false)
}

#[cfg(not(target_os = "windows"))]
#[tauri::command]
pub async fn set_window_cloak(
    _window: tauri::WebviewWindow,
    _cloaked: bool,
) -> Result<bool, String> {
    Ok(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_config() {
        let config = InvisibilityConfig::default();
        assert!(config.exclude_from_capture);
        assert!(config.non_activating);
        assert!(!config.click_through);
    }
}
