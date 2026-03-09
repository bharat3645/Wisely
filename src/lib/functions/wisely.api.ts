import { invoke } from "@tauri-apps/api/core";
import { safeLocalStorage } from "../storage";
import { STORAGE_KEYS } from "@/config";

// Helper function to check if Wisely API should be used
export async function shouldUseWiselyAPI(): Promise<boolean> {
  try {
    // Check if Wisely API is enabled in localStorage
    const wiselyApiEnabled =
      safeLocalStorage.getItem(STORAGE_KEYS.WISELY_API_ENABLED) === "true";
    if (!wiselyApiEnabled) return false;

    // Check if license is available
    const hasLicense = await invoke<boolean>("check_license_status");
    return hasLicense;
  } catch (error) {
    console.warn("Failed to check Wisely API availability:", error);
    return false;
  }
}
