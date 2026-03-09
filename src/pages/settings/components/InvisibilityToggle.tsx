import { Switch, Label, Header } from "@/components";
import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { safeLocalStorage } from "@/lib";

const STORAGE_KEY_INVISIBILITY = "wisely_invisibility_enabled";
const STORAGE_KEY_AUTO_HIDE = "wisely_auto_hide_on_share";

interface InvisibilityToggleProps {
  className?: string;
}

export const InvisibilityToggle = ({ className }: InvisibilityToggleProps) => {
  const [isInvisible, setIsInvisible] = useState(false);
  const [autoHideOnShare, setAutoHideOnShare] = useState(true);
  const [isSupported, setIsSupported] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load initial state from localStorage
  useEffect(() => {
    const savedInvisibility = safeLocalStorage.getItem(STORAGE_KEY_INVISIBILITY);
    const savedAutoHide = safeLocalStorage.getItem(STORAGE_KEY_AUTO_HIDE);
    
    setIsInvisible(savedInvisibility === "true");
    setAutoHideOnShare(savedAutoHide === null ? true : savedAutoHide === "true");
  }, []);

  const handleInvisibilityChange = async (checked: boolean) => {
    setIsLoading(true);
    setError(null);
    
    try {
      if (checked) {
        await invoke("apply_invisibility", { excludeFromCapture: true });
        setIsInvisible(true);
        safeLocalStorage.setItem(STORAGE_KEY_INVISIBILITY, "true");
      } else {
        await invoke("remove_invisibility");
        setIsInvisible(false);
        safeLocalStorage.setItem(STORAGE_KEY_INVISIBILITY, "false");
      }
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.warn("Failed to toggle invisibility:", errorMsg);
      
      if (errorMsg.includes("not supported") || errorMsg.includes("Windows")) {
        setIsSupported(false);
      }
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAutoHideChange = async (checked: boolean) => {
    try {
      await invoke("set_auto_hide_on_share", { enabled: checked });
      setAutoHideOnShare(checked);
      safeLocalStorage.setItem(STORAGE_KEY_AUTO_HIDE, String(checked));
    } catch (e) {
      console.warn("Failed to set auto-hide:", e);
    }
  };

  if (!isSupported) {
    return (
      <div id="invisibility" className={`space-y-2 ${className}`}>
        <Header
          title="Screen Capture Protection"
          description="Hide window from screen capture and recording software"
          isMainTitle
        />
        <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
          <p className="text-sm text-yellow-600 dark:text-yellow-400">
            Screen capture protection is only available on Windows 10 (2004+) and Windows 11.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id="invisibility" className={`space-y-4 ${className}`}>
      <Header
        title="Screen Capture Protection"
        description="Hide window from screen capture and recording software"
        isMainTitle
      />
      
      {/* Main Invisibility Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div>
            <Label className="text-sm font-medium">
              {isInvisible ? "Protection Enabled" : "Enable Protection"}
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              {isInvisible
                ? "Window is hidden from screenshots, OBS, Zoom, Teams, etc."
                : "Window is visible to all screen capture software"}
            </p>
          </div>
        </div>
        <Switch
          checked={isInvisible}
          onCheckedChange={handleInvisibilityChange}
          disabled={isLoading}
          title={`Toggle screen capture protection`}
          aria-label={`Toggle screen capture protection`}
        />
      </div>

      {/* Auto-hide on Screen Share */}
      <div className="flex items-center justify-between pt-2 border-t border-border/50">
        <div className="flex items-center space-x-3">
          <div>
            <Label className="text-sm font-medium">
              Auto-hide on Screen Share
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Automatically hide when screen sharing is detected
            </p>
          </div>
        </div>
        <Switch
          checked={autoHideOnShare}
          onCheckedChange={handleAutoHideChange}
          title="Toggle auto-hide on screen share"
          aria-label="Toggle auto-hide on screen share"
        />
      </div>

      {/* Status indicator */}
      {isInvisible && (
        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <p className="text-sm text-green-600 dark:text-green-400">
              Protected from: PrintScreen, Game Bar, OBS, Zoom, Teams, Discord
            </p>
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
          <p className="text-sm text-red-600 dark:text-red-400">
            Error: {error}
          </p>
        </div>
      )}
    </div>
  );
};
