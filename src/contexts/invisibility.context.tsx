/**
 * Invisibility Context
 * Manages window invisibility state and auto-applies on app startup
 * Uses Windows WDA_EXCLUDEFROMCAPTURE to hide from screen capture/recording
 */

import {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { invoke } from "@tauri-apps/api/core";
import { safeLocalStorage } from "@/lib";

const STORAGE_KEY_INVISIBILITY = "pluely_invisibility_enabled";
const STORAGE_KEY_AUTO_HIDE = "pluely_auto_hide_on_share";

interface InvisibilityState {
  isInvisible: boolean;
  isCloaked: boolean;
  isClickThrough: boolean;
  autoHideOnShare: boolean;
  isScreenSharing: boolean;
}

interface InvisibilityContextType extends InvisibilityState {
  // Actions
  applyInvisibility: () => Promise<boolean>;
  removeInvisibility: () => Promise<boolean>;
  toggleInvisibility: () => Promise<boolean>;
  toggleClickThrough: (enabled: boolean) => Promise<boolean>;
  toggleCloak: (cloaked: boolean) => Promise<boolean>;
  setAutoHideOnShare: (enabled: boolean) => Promise<void>;
  
  // Status
  isSupported: boolean;
  error: string | null;
}

const defaultState: InvisibilityState = {
  isInvisible: false,
  isCloaked: false,
  isClickThrough: false,
  autoHideOnShare: true,
  isScreenSharing: false,
};

const InvisibilityContext = createContext<InvisibilityContextType | undefined>(undefined);

export const InvisibilityProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<InvisibilityState>(defaultState);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Apply invisibility (exclude from screen capture)
  const applyInvisibility = useCallback(async (): Promise<boolean> => {
    try {
      await invoke("apply_invisibility", { excludeFromCapture: true });
      setState(prev => ({ ...prev, isInvisible: true }));
      safeLocalStorage.setItem(STORAGE_KEY_INVISIBILITY, "true");
      setError(null);
      return true;
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.warn("Failed to apply invisibility:", errorMsg);
      
      // Check if it's a platform support issue
      if (errorMsg.includes("not supported") || errorMsg.includes("Windows")) {
        setIsSupported(false);
      }
      setError(errorMsg);
      return false;
    }
  }, []);

  // Remove invisibility (make visible to screen capture again)
  const removeInvisibility = useCallback(async (): Promise<boolean> => {
    try {
      await invoke("remove_invisibility");
      setState(prev => ({ ...prev, isInvisible: false }));
      safeLocalStorage.setItem(STORAGE_KEY_INVISIBILITY, "false");
      setError(null);
      return true;
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.warn("Failed to remove invisibility:", errorMsg);
      setError(errorMsg);
      return false;
    }
  }, []);

  // Toggle invisibility
  const toggleInvisibility = useCallback(async (): Promise<boolean> => {
    if (state.isInvisible) {
      return removeInvisibility();
    } else {
      return applyInvisibility();
    }
  }, [state.isInvisible, applyInvisibility, removeInvisibility]);

  // Set click-through mode
  const toggleClickThrough = useCallback(async (enabled: boolean): Promise<boolean> => {
    try {
      await invoke("set_click_through", { enabled });
      setState(prev => ({ ...prev, isClickThrough: enabled }));
      setError(null);
      return true;
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.warn("Failed to toggle click-through:", errorMsg);
      setError(errorMsg);
      return false;
    }
  }, []);

  // Set window cloak (DWM cloaking)
  const toggleCloak = useCallback(async (cloaked: boolean): Promise<boolean> => {
    try {
      await invoke("set_window_cloak", { cloaked });
      setState(prev => ({ ...prev, isCloaked: cloaked }));
      setError(null);
      return true;
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.warn("Failed to toggle cloak:", errorMsg);
      setError(errorMsg);
      return false;
    }
  }, []);

  // Set auto-hide on screen share
  const setAutoHideOnShare = useCallback(async (enabled: boolean): Promise<void> => {
    try {
      await invoke("set_auto_hide_on_share", { enabled });
      setState(prev => ({ ...prev, autoHideOnShare: enabled }));
      safeLocalStorage.setItem(STORAGE_KEY_AUTO_HIDE, String(enabled));
    } catch (e) {
      console.warn("Failed to set auto-hide on share:", e);
    }
  }, []);

  // Initialize on mount - only run once
  useEffect(() => {
    let isMounted = true;
    
    const initialize = async () => {
      try {
        // Load saved preferences
        const savedInvisibility = safeLocalStorage.getItem(STORAGE_KEY_INVISIBILITY);
        const savedAutoHide = safeLocalStorage.getItem(STORAGE_KEY_AUTO_HIDE);
        
        // Default to disabled for safety (user can enable in settings)
        const shouldBeInvisible = savedInvisibility === "true";
        const autoHideEnabled = savedAutoHide === null ? true : savedAutoHide === "true";
        
        if (isMounted) {
          setState(prev => ({ ...prev, autoHideOnShare: autoHideEnabled }));
        }
        
        // Apply invisibility on startup if enabled
        if (shouldBeInvisible) {
          try {
            await invoke("apply_invisibility", { excludeFromCapture: true });
            if (isMounted) {
              setState(prev => ({ ...prev, isInvisible: true }));
            }
          } catch (e) {
            console.debug("Invisibility not available:", e);
            if (isMounted) {
              setIsSupported(false);
            }
          }
        }
        
        // Try to set auto-hide preference (may fail if not supported)
        try {
          await invoke("set_auto_hide_on_share", { enabled: autoHideEnabled });
        } catch (e) {
          console.debug("Auto-hide on share not available:", e);
        }
        
        // Start screen share monitoring (optional feature)
        try {
          await invoke("start_screen_share_monitoring", { intervalMs: 5000 });
        } catch (e) {
          console.debug("Screen share monitoring not available:", e);
        }
      } catch (e) {
        console.debug("Invisibility initialization failed:", e);
      }
    };
    
    initialize();
    
    return () => {
      isMounted = false;
    };
  }, []); // Empty dependency array - run only once on mount

  const value: InvisibilityContextType = {
    ...state,
    applyInvisibility,
    removeInvisibility,
    toggleInvisibility,
    toggleClickThrough,
    toggleCloak,
    setAutoHideOnShare,
    isSupported,
    error,
  };

  return (
    <InvisibilityContext.Provider value={value}>
      {children}
    </InvisibilityContext.Provider>
  );
};

// Hook to use invisibility context
export const useInvisibility = () => {
  const context = useContext(InvisibilityContext);
  
  if (!context) {
    throw new Error("useInvisibility must be used within an InvisibilityProvider");
  }
  
  return context;
};

export default InvisibilityProvider;
