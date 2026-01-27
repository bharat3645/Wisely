/**
 * Global Navigation Shortcuts Component
 * Provides app-wide keyboard shortcuts for navigation
 * 
 * Shortcuts:
 * - Ctrl+Shift+I: Toggle Interview Mode
 * - Ctrl+Shift+D: Go to Dashboard
 * - Ctrl+,: Open Settings
 */

import { useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export function GlobalNavigationShortcuts() {
  const navigate = useNavigate();
  const location = useLocation();

  // Handle keydown events for navigation
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      const isCtrl = event.ctrlKey || event.metaKey;
      const isShift = event.shiftKey;
      const key = event.key.toLowerCase();

      // Ctrl+Shift+I: Toggle Interview Mode
      if (isCtrl && isShift && key === "i") {
        event.preventDefault();
        event.stopPropagation();
        if (location.pathname === "/interview-mode") {
          navigate("/dashboard");
        } else {
          navigate("/interview-mode");
        }
        return;
      }

      // Ctrl+Shift+D: Go to Dashboard
      if (isCtrl && isShift && key === "d") {
        event.preventDefault();
        event.stopPropagation();
        navigate("/dashboard");
        return;
      }

      // Ctrl+,: Open Settings
      if (isCtrl && !isShift && key === ",") {
        event.preventDefault();
        event.stopPropagation();
        navigate("/settings");
        return;
      }

      // Escape: Go back or to dashboard
      if (key === "escape" && !isCtrl && !isShift) {
        // Only handle escape if not in a modal or dialog
        const isInModal = document.querySelector('[role="dialog"]') !== null;
        if (!isInModal && location.pathname !== "/dashboard" && location.pathname !== "/") {
          event.preventDefault();
          navigate("/dashboard");
        }
      }
    },
    [navigate, location.pathname]
  );

  // Register event listener
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // This component doesn't render anything
  return null;
}

export default GlobalNavigationShortcuts;
