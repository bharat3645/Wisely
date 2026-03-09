import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";

export interface ScreenShareEvent {
  is_sharing: boolean;
  app_name?: string;
}

export const useStealthMode = () => {
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [sharingApp, setSharingApp] = useState<string | undefined>(undefined);

  useEffect(() => {
    const unlistenPromise = listen<ScreenShareEvent>(
      "screen-share-status",
      async (event) => {
        const { is_sharing, app_name } = event.payload;
        setIsScreenSharing(is_sharing);
        setSharingApp(app_name);

        if (is_sharing) {
          console.log(`[StealthMode] Screen sharing detected via ${app_name || "unknown app"}! Hiding window.`);
          try {
            const win = getCurrentWindow();
            await win.hide();
          } catch (error) {
            console.error("Failed to hide window:", error);
          }
        }
      }
    );

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  return {
    isScreenSharing,
    sharingApp,
  };
};
