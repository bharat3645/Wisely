/**
 * Multi-Model AI Orchestrator
 * Intelligently routes queries to fast or smart models based on complexity
 */

import { fetch as tauriFetch } from "@tauri-apps/plugin-http";

// Model configurations
export interface ModelConfig {
  id: string;
  name: string;
  provider: "ollama" | "openai" | "anthropic" | "custom";
  endpoint: string;
  speed: "fast" | "medium" | "slow";
  quality: "basic" | "good" | "excellent";
  specialization: ("general" | "coding" | "vision" | "math" | "reasoning")[];
  maxTokens: number;
  contextWindow: number;
  estimatedLatencyMs: number;
}

// Default model configurations
export const DEFAULT_MODELS: ModelConfig[] = [
  {
    id: "llama3.2:3b",
    name: "Llama 3.2 3B",
    provider: "ollama",
    endpoint: "http://localhost:11434",
    speed: "fast",
    quality: "basic",
    specialization: ["general"],
    maxTokens: 2048,
    contextWindow: 4096,
    estimatedLatencyMs: 25,
  },
  {
    id: "deepseek-coder:6.7b",
    name: "DeepSeek Coder 6.7B",
    provider: "ollama",
    endpoint: "http://localhost:11434",
    speed: "medium",
    quality: "excellent",
    specialization: ["coding"],
    maxTokens: 4096,
    contextWindow: 16384,
    estimatedLatencyMs: 100,
  },
  {
    id: "deepseek-coder:33b",
    name: "DeepSeek Coder 33B",
    provider: "ollama",
    endpoint: "http://localhost:11434",
    speed: "slow",
    quality: "excellent",
    specialization: ["coding", "reasoning"],
    maxTokens: 8192,
    contextWindow: 16384,
    estimatedLatencyMs: 300,
  },
  {
    id: "llava:7b",
    name: "LLaVA 7B",
    provider: "ollama",
    endpoint: "http://localhost:11434",
    speed: "medium",
    quality: "good",
    specialization: ["vision"],
    maxTokens: 2048,
    contextWindow: 4096,
    estimatedLatencyMs: 200,
  },
  {
    id: "qwen2.5:7b",
    name: "Qwen 2.5 7B",
    provider: "ollama",
    endpoint: "http://localhost:11434",
    speed: "medium",
    quality: "excellent",
    specialization: ["general", "reasoning", "math"],
    maxTokens: 4096,
    contextWindow: 32768,
    estimatedLatencyMs: 80,
  },
  {
    id: "llama3.2-vision:11b",
    name: "Llama 3.2 Vision 11B",
    provider: "ollama",
    endpoint: "http://localhost:11434",
    speed: "medium",
    quality: "excellent",
    specialization: ["vision"],
    maxTokens: 4096,
    contextWindow: 8192,
    estimatedLatencyMs: 250,
  },
];

// Query classification
export type QueryType =
  | "quick_fact"
  | "definition"
  | "code_solution"
  | "code_review"
  | "system_design"
  | "algorithm_analysis"
  | "debug"
  | "explain"
  | "vision"
  | "behavioral"
  | "unknown";

export interface QueryAnalysis {
  type: QueryType;
  complexity: "low" | "medium" | "high";
  requiresVision: boolean;
  requiresCoding: boolean;
  requiresReasoning: boolean;
  suggestedModel: string;
  estimatedLatencyMs: number;
}

// Orchestrator class
export class ModelOrchestrator {
  private models: ModelConfig[] = DEFAULT_MODELS;
  private availableModels: Set<string> = new Set();
  private modelLatencyHistory: Map<string, number[]> = new Map();

  constructor() {
    this.checkAvailableModels();
  }

  /**
   * Check which models are available locally
   */
  async checkAvailableModels(): Promise<string[]> {
    try {
      const response = await tauriFetch("http://localhost:11434/api/tags", {
        method: "GET",
      });

      if (response.ok) {
        const data = await response.json() as { models: { name: string }[] };
        this.availableModels = new Set(data.models.map((m) => m.name));
        console.log("[Orchestrator] Available models:", Array.from(this.availableModels));
      }
    } catch (error) {
      console.warn("[Orchestrator] Could not check available models:", error);
    }

    return Array.from(this.availableModels);
  }

  /**
   * Analyze query to determine best model
   */
  analyzeQuery(query: string, hasImage: boolean = false): QueryAnalysis {
    const lowerQuery = query.toLowerCase();

    // Detect query type
    let type: QueryType = "unknown";
    let complexity: "low" | "medium" | "high" = "medium";
    let requiresCoding = false;
    let requiresReasoning = false;

    // Quick facts / definitions
    if (/^(what is|define|meaning of|explain briefly)/i.test(query)) {
      type = "definition";
      complexity = "low";
    }
    // Code solution
    else if (
      /write|implement|create|solve|code|function|algorithm|leetcode/i.test(lowerQuery)
    ) {
      type = "code_solution";
      complexity = this.assessCodingComplexity(lowerQuery);
      requiresCoding = true;
      requiresReasoning = complexity === "high";
    }
    // Code review
    else if (/review|check|bug|error|fix|wrong|issue/i.test(lowerQuery)) {
      type = "code_review";
      complexity = "medium";
      requiresCoding = true;
    }
    // System design
    else if (/design|architecture|scale|distributed|system/i.test(lowerQuery)) {
      type = "system_design";
      complexity = "high";
      requiresReasoning = true;
    }
    // Algorithm analysis
    else if (/complexity|big\s*o|time|space|optimize/i.test(lowerQuery)) {
      type = "algorithm_analysis";
      complexity = "medium";
      requiresCoding = true;
    }
    // Debug
    else if (/debug|trace|step through|why.*not working/i.test(lowerQuery)) {
      type = "debug";
      complexity = "high";
      requiresCoding = true;
      requiresReasoning = true;
    }
    // Explain
    else if (/explain|how does|why does|describe/i.test(lowerQuery)) {
      type = "explain";
      complexity = "medium";
    }
    // Behavioral
    else if (/tell me about|describe a time|situation|experience/i.test(lowerQuery)) {
      type = "behavioral";
      complexity = "low";
    }
    // Vision (has image)
    else if (hasImage) {
      type = "vision";
      complexity = "medium";
    }

    // Select best model
    const suggestedModel = this.selectBestModel(
      type,
      complexity,
      hasImage,
      requiresCoding,
      requiresReasoning
    );

    const modelConfig = this.models.find((m) => m.id === suggestedModel);
    const estimatedLatencyMs = modelConfig?.estimatedLatencyMs || 100;

    return {
      type,
      complexity,
      requiresVision: hasImage,
      requiresCoding,
      requiresReasoning,
      suggestedModel,
      estimatedLatencyMs,
    };
  }

  /**
   * Assess complexity of coding problem
   */
  private assessCodingComplexity(query: string): "low" | "medium" | "high" {
    const hardPatterns = [
      "dynamic programming",
      "dp",
      "graph",
      "tree",
      "backtracking",
      "trie",
      "segment tree",
      "binary indexed",
      "shortest path",
      "topological",
      "union find",
      "hard",
    ];

    const easyPatterns = [
      "reverse",
      "sum",
      "maximum",
      "minimum",
      "simple",
      "basic",
      "easy",
      "hello world",
      "fibonacci",
    ];

    if (hardPatterns.some((p) => query.includes(p))) return "high";
    if (easyPatterns.some((p) => query.includes(p))) return "low";
    return "medium";
  }

  /**
   * Select the best model for the query
   */
  private selectBestModel(
    type: QueryType,
    complexity: "low" | "medium" | "high",
    requiresVision: boolean,
    requiresCoding: boolean,
    requiresReasoning: boolean
  ): string {
    // Filter available models
    const available = this.models.filter((m) =>
      this.availableModels.has(m.id)
    );

    if (available.length === 0) {
      // Fallback to first model in list
      return this.models[0]?.id || "llama3.2:3b";
    }

    // Vision required
    if (requiresVision) {
      const visionModels = available.filter((m) =>
        m.specialization.includes("vision")
      );
      if (visionModels.length > 0) {
        return visionModels[0].id;
      }
    }

    // Coding required
    if (requiresCoding) {
      const codingModels = available.filter((m) =>
        m.specialization.includes("coding")
      );

      if (codingModels.length > 0) {
        // For complex problems, use larger model
        if (complexity === "high") {
          const bestCoding = codingModels.sort(
            (a, b) => b.estimatedLatencyMs - a.estimatedLatencyMs
          )[0];
          return bestCoding.id;
        }
        // For simple problems, use faster model
        const fastCoding = codingModels.sort(
          (a, b) => a.estimatedLatencyMs - b.estimatedLatencyMs
        )[0];
        return fastCoding.id;
      }
    }

    // Quick queries - use fastest model
    if (complexity === "low" || type === "quick_fact" || type === "definition") {
      const fastest = available.sort(
        (a, b) => a.estimatedLatencyMs - b.estimatedLatencyMs
      )[0];
      return fastest.id;
    }

    // Complex reasoning
    if (requiresReasoning || type === "system_design") {
      const reasoningModels = available.filter(
        (m) =>
          m.specialization.includes("reasoning") || m.quality === "excellent"
      );
      if (reasoningModels.length > 0) {
        return reasoningModels[0].id;
      }
    }

    // Default: balanced choice
    const balanced = available.find((m) => m.speed === "medium") || available[0];
    return balanced.id;
  }

  /**
   * Record latency for model performance tracking
   */
  recordLatency(modelId: string, latencyMs: number): void {
    const history = this.modelLatencyHistory.get(modelId) || [];
    history.push(latencyMs);

    // Keep last 20 measurements
    if (history.length > 20) {
      history.shift();
    }

    this.modelLatencyHistory.set(modelId, history);

    // Update estimated latency
    const model = this.models.find((m) => m.id === modelId);
    if (model) {
      const avgLatency = history.reduce((a, b) => a + b, 0) / history.length;
      model.estimatedLatencyMs = Math.round(avgLatency);
    }
  }

  /**
   * Get model recommendation
   */
  getModelRecommendation(query: string, hasImage: boolean = false): {
    model: string;
    reason: string;
    estimatedMs: number;
  } {
    const analysis = this.analyzeQuery(query, hasImage);

    let reason = "";
    switch (analysis.type) {
      case "code_solution":
        reason = `Coding problem (${analysis.complexity} complexity)`;
        break;
      case "system_design":
        reason = "System design requires detailed reasoning";
        break;
      case "vision":
        reason = "Image analysis required";
        break;
      case "quick_fact":
      case "definition":
        reason = "Quick query, using fastest model";
        break;
      default:
        reason = `${analysis.type} query`;
    }

    return {
      model: analysis.suggestedModel,
      reason,
      estimatedMs: analysis.estimatedLatencyMs,
    };
  }

  /**
   * Get available models
   */
  getAvailableModels(): ModelConfig[] {
    return this.models.filter((m) => this.availableModels.has(m.id));
  }

  /**
   * Add custom model
   */
  addModel(config: ModelConfig): void {
    this.models.push(config);
  }
}

// Singleton instance
export const modelOrchestrator = new ModelOrchestrator();

// Export convenience functions
export const analyzeQuery = (query: string, hasImage?: boolean) =>
  modelOrchestrator.analyzeQuery(query, hasImage);
export const getModelRecommendation = (query: string, hasImage?: boolean) =>
  modelOrchestrator.getModelRecommendation(query, hasImage);
export const getAvailableModels = () => modelOrchestrator.getAvailableModels();
