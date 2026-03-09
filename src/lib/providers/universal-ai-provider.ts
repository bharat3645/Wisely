/**
 * Universal AI Provider
 * Works on ANY Windows system with ANY specs
 * 
 * Features:
 * - Auto-detects hardware (GPU, VRAM, RAM, CPU)
 * - Chooses optimal AI backend (Ollama, AirLLM, CPU-only)
 * - Supports 70B models on 4GB VRAM via AirLLM
 * - Falls back gracefully on low-end systems
 */

import { invoke } from "@tauri-apps/api/core";
import { fetch as tauriFetch } from "@tauri-apps/plugin-http";

// ============================================
// HARDWARE DETECTION
// ============================================

export interface SystemSpecs {
  gpuName: string;
  gpuVramMb: number;
  totalRamMb: number;
  availableRamMb: number;
  cpuCores: number;
  cpuName: string;
  os: "windows" | "macos" | "linux";
  hasNvidiaGpu: boolean;
  hasAmdGpu: boolean;
  hasIntelGpu: boolean;
  recommendedBackend: AIBackend;
  recommendedModels: string[];
}

export type AIBackend = 
  | "ollama"           // Standard Ollama (needs decent GPU)
  | "airllm"           // AirLLM for low VRAM (4GB can run 70B)
  | "llamacpp"         // llama.cpp for CPU/GPU hybrid
  | "cpu_only"         // Pure CPU inference
  | "api"              // Cloud API fallback
  | "tiny_local";      // Ultra-small models for very weak systems

// Model tiers based on system specs
export interface ModelTier {
  name: string;
  minVramMb: number;
  minRamMb: number;
  models: string[];
  backend: AIBackend;
  description: string;
}

export const MODEL_TIERS: ModelTier[] = [
  {
    name: "powerful",
    minVramMb: 16000,
    minRamMb: 32000,
    models: ["llama3.1:70b", "deepseek-coder:33b", "qwen2.5:72b"],
    backend: "ollama",
    description: "Full-sized models, best quality"
  },
  {
    name: "standard",
    minVramMb: 8000,
    minRamMb: 16000,
    models: ["llama3.2:8b", "deepseek-coder:6.7b", "qwen2.5:7b", "codellama:13b"],
    backend: "ollama",
    description: "Mid-sized models, great balance"
  },
  {
    name: "efficient",
    minVramMb: 4000,
    minRamMb: 8000,
    models: ["llama3.2:3b", "phi3:mini", "gemma2:2b", "qwen2.5:1.5b"],
    backend: "ollama",
    description: "Small models, fast responses"
  },
  {
    name: "airllm_large",
    minVramMb: 4000,  // AirLLM can run 70B on 4GB!
    minRamMb: 16000,
    models: ["meta-llama/Llama-2-70b-hf", "Qwen/Qwen2.5-72B"],
    backend: "airllm",
    description: "Large models via AirLLM layer-by-layer inference"
  },
  {
    name: "cpu_capable",
    minVramMb: 0,
    minRamMb: 8000,
    models: ["tinyllama:1.1b", "phi2", "stablelm-zephyr:3b"],
    backend: "llamacpp",
    description: "CPU-optimized models"
  },
  {
    name: "minimal",
    minVramMb: 0,
    minRamMb: 4000,
    models: ["tinyllama:1.1b", "orca-mini:3b"],
    backend: "cpu_only",
    description: "Minimal resource usage"
  },
  {
    name: "api_fallback",
    minVramMb: 0,
    minRamMb: 0,
    models: ["gpt-4o-mini", "claude-3-haiku"],
    backend: "api",
    description: "Cloud API when local isn't possible"
  }
];

// ============================================
// PROVIDER CONFIGURATION
// ============================================

export interface ProviderConfig {
  backend: AIBackend;
  endpoint: string;
  model: string;
  apiKey?: string;
  options: Record<string, unknown>;
}

export interface UniversalProviderState {
  initialized: boolean;
  specs: SystemSpecs | null;
  activeProvider: ProviderConfig | null;
  availableBackends: AIBackend[];
  error: string | null;
}

// ============================================
// UNIVERSAL AI PROVIDER CLASS
// ============================================

export class UniversalAIProvider {
  private state: UniversalProviderState = {
    initialized: false,
    specs: null,
    activeProvider: null,
    availableBackends: [],
    error: null
  };

  /**
   * Initialize the provider - auto-detect hardware and configure
   */
  async initialize(): Promise<SystemSpecs> {
    console.log("[UniversalAI] Initializing...");
    
    // Detect hardware specs
    const specs = await this.detectHardware();
    this.state.specs = specs;
    
    // Detect available backends
    this.state.availableBackends = await this.detectAvailableBackends();
    
    // Auto-configure best provider
    await this.autoConfigureProvider();
    
    this.state.initialized = true;
    console.log("[UniversalAI] Initialized with:", this.state.activeProvider);
    
    return specs;
  }

  /**
   * Detect system hardware specifications
   */
  private async detectHardware(): Promise<SystemSpecs> {
    try {
      // Try to get hardware info from Rust backend
      const hwInfo = await invoke<{
        gpu_name: string;
        gpu_vram_mb: number;
        total_ram_mb: number;
        available_ram_mb: number;
        cpu_cores: number;
        cpu_name: string;
      }>("get_hardware_info").catch(() => null);

      if (hwInfo) {
        return this.processHardwareInfo(hwInfo);
      }
    } catch (e) {
      console.warn("[UniversalAI] Hardware detection via Rust failed, using defaults");
    }

    // Fallback: Estimate from navigator
    const ram = (navigator as { deviceMemory?: number }).deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;

    return {
      gpuName: "Unknown",
      gpuVramMb: 0, // Assume no dedicated GPU
      totalRamMb: ram * 1024,
      availableRamMb: ram * 512, // Estimate 50% available
      cpuCores: cores,
      cpuName: "Unknown",
      os: "windows",
      hasNvidiaGpu: false,
      hasAmdGpu: false,
      hasIntelGpu: false,
      recommendedBackend: "cpu_only",
      recommendedModels: ["tinyllama:1.1b"]
    };
  }

  private processHardwareInfo(hwInfo: {
    gpu_name: string;
    gpu_vram_mb: number;
    total_ram_mb: number;
    available_ram_mb: number;
    cpu_cores: number;
    cpu_name: string;
  }): SystemSpecs {
    const gpuName = hwInfo.gpu_name.toLowerCase();
    const hasNvidia = gpuName.includes("nvidia") || gpuName.includes("geforce") || gpuName.includes("rtx") || gpuName.includes("gtx");
    const hasAmd = gpuName.includes("amd") || gpuName.includes("radeon");
    const hasIntel = gpuName.includes("intel") && gpuName.includes("arc");

    // Determine recommended backend and models
    let recommendedBackend: AIBackend = "cpu_only";
    let recommendedModels: string[] = ["tinyllama:1.1b"];

    if (hwInfo.gpu_vram_mb >= 16000) {
      recommendedBackend = "ollama";
      recommendedModels = ["llama3.2:8b", "deepseek-coder:6.7b", "qwen2.5:7b"];
    } else if (hwInfo.gpu_vram_mb >= 8000) {
      recommendedBackend = "ollama";
      recommendedModels = ["llama3.2:3b", "phi3:mini", "deepseek-coder:6.7b"];
    } else if (hwInfo.gpu_vram_mb >= 4000) {
      // With AirLLM, even 4GB can run large models!
      recommendedBackend = "airllm";
      recommendedModels = ["meta-llama/Llama-2-70b-hf", "llama3.2:3b"];
    } else if (hwInfo.total_ram_mb >= 8000) {
      recommendedBackend = "llamacpp";
      recommendedModels = ["tinyllama:1.1b", "phi2"];
    }

    return {
      gpuName: hwInfo.gpu_name,
      gpuVramMb: hwInfo.gpu_vram_mb,
      totalRamMb: hwInfo.total_ram_mb,
      availableRamMb: hwInfo.available_ram_mb,
      cpuCores: hwInfo.cpu_cores,
      cpuName: hwInfo.cpu_name,
      os: "windows",
      hasNvidiaGpu: hasNvidia,
      hasAmdGpu: hasAmd,
      hasIntelGpu: hasIntel,
      recommendedBackend,
      recommendedModels
    };
  }

  /**
   * Detect which AI backends are available
   */
  private async detectAvailableBackends(): Promise<AIBackend[]> {
    const available: AIBackend[] = [];

    // Check Ollama
    try {
      const response = await tauriFetch("http://localhost:11434/api/tags", {
        method: "GET",
        connectTimeout: 2000
      });
      if (response.ok) {
        available.push("ollama");
      }
    } catch {
      // Ollama not running
    }

    // Check if AirLLM Python script exists
    try {
      const hasAirLLM = await invoke<boolean>("check_airllm_available").catch(() => false);
      if (hasAirLLM) {
        available.push("airllm");
      }
    } catch {
      // AirLLM not available
    }

    // CPU-only is always available
    available.push("cpu_only");
    available.push("api"); // API is always available if user has key

    return available;
  }

  /**
   * Auto-configure the best provider based on detected hardware
   */
  private async autoConfigureProvider(): Promise<void> {
    if (!this.state.specs) return;

    const specs = this.state.specs;
    const backends = this.state.availableBackends;

    // Find the best tier we can support
    for (const tier of MODEL_TIERS) {
      if (
        specs.gpuVramMb >= tier.minVramMb &&
        specs.totalRamMb >= tier.minRamMb &&
        backends.includes(tier.backend)
      ) {
        this.state.activeProvider = {
          backend: tier.backend,
          endpoint: this.getEndpointForBackend(tier.backend),
          model: tier.models[0],
          options: {}
        };
        console.log(`[UniversalAI] Selected tier: ${tier.name} - ${tier.description}`);
        return;
      }
    }

    // Fallback to API
    this.state.activeProvider = {
      backend: "api",
      endpoint: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      options: {}
    };
  }

  private getEndpointForBackend(backend: AIBackend): string {
    switch (backend) {
      case "ollama":
        return "http://localhost:11434";
      case "airllm":
        return "http://localhost:8765"; // Local AirLLM server
      case "llamacpp":
        return "http://localhost:8080";
      case "api":
        return "https://api.openai.com/v1";
      default:
        return "http://localhost:11434";
    }
  }

  /**
   * Generate completion using the best available backend
   */
  async complete(prompt: string, options: {
    maxTokens?: number;
    temperature?: number;
    stream?: boolean;
    image?: string; // Base64 image data
  } = {}): Promise<string> {
    if (!this.state.activeProvider) {
      await this.initialize();
    }

    const provider = this.state.activeProvider!;

    switch (provider.backend) {
      case "ollama":
        return this.completeWithOllama(prompt, options);
      case "airllm":
        return this.completeWithAirLLM(prompt, options);
      case "llamacpp":
        return this.completeWithLlamaCpp(prompt, options);
      case "api":
        return this.completeWithAPI(prompt, options);
      default:
        return this.completeWithOllama(prompt, options);
    }
  }

  private async completeWithOllama(prompt: string, options: {
    maxTokens?: number;
    temperature?: number;
    image?: string;
  }): Promise<string> {
    const provider = this.state.activeProvider!;
    
    // Prepare body
    const body: any = {
      model: provider.model,
      prompt,
      stream: false,
      options: {
        num_predict: options.maxTokens || 500,
        temperature: options.temperature || 0.7
      }
    };

    // Add image if provided
    if (options.image) {
      body.images = [options.image];
    }

    const response = await tauriFetch(`${provider.endpoint}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const data = await response.json() as { response: string };
    return data.response;
  }

  private async completeWithAirLLM(prompt: string, options: {
    maxTokens?: number;
  }): Promise<string> {
    // AirLLM runs as a Python server, call it
    const provider = this.state.activeProvider!;
    
    const response = await tauriFetch(`${provider.endpoint}/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        max_new_tokens: options.maxTokens || 100,
        compression: "4bit" // Use 4-bit quantization for speed
      })
    });

    const data = await response.json() as { text: string };
    return data.text;
  }

  private async completeWithLlamaCpp(prompt: string, options: {
    maxTokens?: number;
    temperature?: number;
  }): Promise<string> {
    const provider = this.state.activeProvider!;
    
    const response = await tauriFetch(`${provider.endpoint}/completion`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        n_predict: options.maxTokens || 500,
        temperature: options.temperature || 0.7
      })
    });

    const data = await response.json() as { content: string };
    return data.content;
  }

  private async completeWithAPI(prompt: string, options: {
    maxTokens?: number;
    temperature?: number;
    image?: string;
  }): Promise<string> {
    // Only pass image if supported by the provider logic in the backend command or modify the prompt
    // For now, if image is present, we might need a different command or handle it in prompt
    // But since the backend `chat_stream_response` might not support images directly yet in this codebase's version of it:
    
    // TODO: Ideally we update `chat_stream_response` to accept images too.
    // For now, we'll append a note if image is missing, or just pass text.
    
    return invoke<string>("chat_stream_response", {
      message: prompt, // If specific image support is needed for API, we need to update the Rust command signature
      maxTokens: options.maxTokens || 500
    });
  }

  /**
   * Get current provider state
   */
  getState(): UniversalProviderState {
    return { ...this.state };
  }

  /**
   * Force switch to a specific backend
   */
  async switchBackend(backend: AIBackend, model: string): Promise<void> {
    this.state.activeProvider = {
      backend,
      endpoint: this.getEndpointForBackend(backend),
      model,
      options: {}
    };
  }

  /**
   * Get available models for current backend
   */
  async getAvailableModels(): Promise<string[]> {
    if (!this.state.activeProvider) return [];

    if (this.state.activeProvider.backend === "ollama") {
      try {
        const response = await tauriFetch("http://localhost:11434/api/tags");
        const data = await response.json() as { models: { name: string }[] };
        return data.models.map((m) => m.name);
      } catch {
        return [];
      }
    }

    // Return tier models for other backends
    const tier = MODEL_TIERS.find(t => t.backend === this.state.activeProvider?.backend);
    return tier?.models || [];
  }
}

// Singleton instance
export const universalAI = new UniversalAIProvider();

// Export convenience functions
export const initializeUniversalAI = () => universalAI.initialize();
export const completeWithUniversalAI = (prompt: string, options?: { maxTokens?: number; temperature?: number }) => 
  universalAI.complete(prompt, options);
export const getUniversalAIState = () => universalAI.getState();
