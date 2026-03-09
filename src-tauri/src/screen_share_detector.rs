use std::time::Duration;
use tauri::{AppHandle, Emitter, Runtime};
use tokio::time::sleep;

#[cfg(target_os = "windows")]
use windows::Win32::Foundation::{BOOL, HWND, LPARAM};
#[cfg(target_os = "windows")]
use windows::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindowTextW, IsWindowVisible};

#[derive(Clone, serde::Serialize)]
pub struct ScreenShareEvent {
    pub is_sharing: bool,
    pub app_name: Option<String>,
}

#[cfg(target_os = "windows")]
unsafe extern "system" fn enum_window_callback(hwnd: HWND, lparam: LPARAM) -> BOOL {
    let found_ptr = lparam.0 as *mut bool;
    if *found_ptr {
        return BOOL(0); // Stop enumeration if found
    }

    if IsWindowVisible(hwnd).as_bool() {
        let mut text: [u16; 512] = [0; 512];
        let len = GetWindowTextW(hwnd, &mut text);
        if len > 0 {
            let window_title = String::from_utf16_lossy(&text[..len as usize]);
            let lower_title = window_title.to_lowercase();

            // Heuristic keywords for screen sharing specific to apps
            // "stop sharing" is a common button on overlay bars
            let indicators = [
                "stop sharing",
                "is sharing your screen",
                "sharing window",
                "webex", // Often puts "Sharing" in title
                "screen broadcast",
            ];

            for indicator in indicators {
                if lower_title.contains(indicator) {
                    *found_ptr = true;
                    return BOOL(0);
                }
            }
        }
    }
    BOOL(1)
}

#[cfg(target_os = "windows")]
pub fn is_screen_sharing() -> bool {
    let mut found = false;
    unsafe {
        let _ = EnumWindows(
            Some(enum_window_callback),
            LPARAM(&mut found as *mut bool as isize),
        );
    }
    found
}

#[cfg(not(target_os = "windows"))]
pub fn is_screen_sharing() -> bool {
    // Placeholder for MacOS/Linux
    false
}

pub fn start_monitoring<R: Runtime>(app: AppHandle<R>) {
    tauri::async_runtime::spawn(async move {
        let mut was_sharing = false;
        loop {
            let is_sharing = is_screen_sharing();

            if is_sharing != was_sharing {
                was_sharing = is_sharing;
                let _ = app.emit(
                    "screen-share-status",
                    ScreenShareEvent {
                        is_sharing,
                        app_name: if is_sharing {
                            Some("Detected Screen Share".to_string())
                        } else {
                            None
                        },
                    },
                );
            }

            sleep(Duration::from_secs(2)).await;
        }
    });
}

#[tauri::command]
pub fn check_screen_share_status() -> bool {
    is_screen_sharing()
}
