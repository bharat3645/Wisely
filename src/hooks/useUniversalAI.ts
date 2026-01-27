/**
 * useUniversalAI Hook
 * Provides easy access to the Universal AI Provider with hardware detection
 */

import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  universalAI,
  type SystemSpecs,
  type UniversalProviderState,
  type AIBackend,
} from "@/lib/providers/universal-ai-provider";

export interface UseUniversalAIReturn {
  // State
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  specs: SystemSpecs | null;
  state: UniversalProviderState;
  
  // Actions
  initialize: () => Promise<void>;
  complete: (prompt: string, options?: { maxTokens?: number; temperature?: number }) => Promise<string>;
  switchBackend: (backend: AIBackend, model: string) => Promise<void>;
  getAvailableModels: () => Promise<string[]>;
  
  // Hardware info
  hardwareInfo: HardwareInfo | null;
  refreshHardware: () => Promise<void>;
}

interface HardwareInfo {
  gpuName: string;
  gpuVramMb: number;
  totalRamMb: number;
  availableRamMb: number;
  cpuCores: number;
  cpuName: string;
}

export function useUniversalAI(): UseUniversalAIReturn {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [specs, setSpecs] = useState<SystemSpecs | null>(null);
  const [state, setState] = useState<UniversalProviderState>(universalAI.getState());
  const [hardwareInfo, setHardwareInfo] = useState<HardwareInfo | null>(null);

  // Initialize on mount
  const initialize = useCallback(async () => {
    if (isInitialized) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const detectedSpecs = await universalAI.initialize();
      setSpecs(detectedSpecs);
      setState(universalAI.getState());
      setIsInitialized(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to initialize AI provider");
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized]);

  // Refresh hardware info
  const refreshHardware = useCallback(async () => {
    try {
      const info = await invoke<HardwareInfo>("get_hardware_info");
      setHardwareInfo(info);
    } catch (e) {
      console.warn("Could not get hardware info:", e);
    }
  }, []);

  // Auto-initialize on mount
  useEffect(() => {
    initialize();
    refreshHardware();
  }, [initialize, refreshHardware]);

  // Complete a prompt
  const complete = useCallback(async (
    prompt: string,
    options?: { maxTokens?: number; temperature?: number }
  ): Promise<string> => {
    if (!isInitialized) {
      await initialize();
    }
    
    setIsLoading(true);
    try {
      const result = await universalAI.complete(prompt, options);
      return result;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, initialize]);

  // Switch backend
  const switchBackend = useCallback(async (backend: AIBackend, model: string) => {
    await universalAI.switchBackend(backend, model);
    setState(universalAI.getState());
  }, []);

  // Get available models
  const getAvailableModels = useCallback(async (): Promise<string[]> => {
    return universalAI.getAvailableModels();
  }, []);

  return {
    isInitialized,
    isLoading,
    error,
    specs,
    state,
    initialize,
    complete,
    switchBackend,
    getAvailableModels,
    hardwareInfo,
    refreshHardware,
  };
}

/**
 * useInvisibility Hook
 * Controls window invisibility for screen capture protection
 */
export interface UseInvisibilityReturn {
  isInvisible: boolean;
  isCloaked: boolean;
  isClickThrough: boolean;
  
  applyInvisibility: () => Promise<void>;
  removeInvisibility: () => Promise<void>;
  toggleClickThrough: (enabled: boolean) => Promise<void>;
  toggleCloak: (cloaked: boolean) => Promise<void>;
}

export function useInvisibility(): UseInvisibilityReturn {
  const [isInvisible, setIsInvisible] = useState(false);
  const [isCloaked, setIsCloaked] = useState(false);
  const [isClickThrough, setIsClickThrough] = useState(false);

  const applyInvisibility = useCallback(async () => {
    try {
      await invoke("apply_invisibility", { excludeFromCapture: true });
      setIsInvisible(true);
    } catch (e) {
      console.error("Failed to apply invisibility:", e);
    }
  }, []);

  const removeInvisibility = useCallback(async () => {
    try {
      await invoke("remove_invisibility");
      setIsInvisible(false);
    } catch (e) {
      console.error("Failed to remove invisibility:", e);
    }
  }, []);

  const toggleClickThrough = useCallback(async (enabled: boolean) => {
    try {
      await invoke("set_click_through", { enabled });
      setIsClickThrough(enabled);
    } catch (e) {
      console.error("Failed to toggle click-through:", e);
    }
  }, []);

  const toggleCloak = useCallback(async (cloaked: boolean) => {
    try {
      await invoke("set_window_cloak", { cloaked });
      setIsCloaked(cloaked);
    } catch (e) {
      console.error("Failed to toggle cloak:", e);
    }
  }, []);

  // Auto-apply invisibility on mount
  useEffect(() => {
    applyInvisibility();
  }, [applyInvisibility]);

  return {
    isInvisible,
    isCloaked,
    isClickThrough,
    applyInvisibility,
    removeInvisibility,
    toggleClickThrough,
    toggleCloak,
  };
}

export default useUniversalAI;
