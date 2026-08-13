/**
 * Screen Reading System - OCR + Vision AI
 * Continuous screen monitoring for interview assistance
 */

import { invoke } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import Tesseract from "tesseract.js";
import { universalAI } from "../providers/universal-ai-provider";


// Configuration
export const SCREEN_READER_CONFIG = {
  captureIntervalMs: 2000, // Capture every 2 seconds
  ocrEnabled: true,
  visionEnabled: true,
  autoAnalyze: true,
  detectCode: true,
  detectQuestions: true,
  detectDiagrams: true,
};

// Types
export interface ScreenCapture {
  imageBase64: string;
  timestamp: number;
  monitorIndex: number;
  width: number;
  height: number;
}

export interface ScreenAnalysis {
  text: string;
  codeBlocks: CodeBlock[];
  questions: DetectedQuestion[];
  diagrams: DetectedDiagram[];
  context: string;
  suggestions: string[];
  timestamp: number;
}

export interface CodeBlock {
  code: string;
  language: string;
  lineNumbers: { start: number; end: number };
  hasErrors: boolean;
  errorMessage?: string;
}

export interface DetectedQuestion {
  text: string;
  type: "coding" | "system-design" | "behavioral" | "general";
  difficulty?: "easy" | "medium" | "hard";
  pattern?: string;
  suggestedApproach?: string;
}

export interface DetectedDiagram {
  type: "flowchart" | "architecture" | "uml" | "unknown";
  description: string;
  components: string[];
}

// Screen Reader Class
export class ScreenReader {
  private isActive: boolean = false;
  private captureInterval: NodeJS.Timeout | null = null;
  private lastAnalysis: ScreenAnalysis | null = null;
  private onAnalysisCallback: ((analysis: ScreenAnalysis) => void) | null = null;

  constructor() {
    this.setupEventListeners();
  }

  private async setupEventListeners() {
    // Listen for manual capture requests
    await listen("screen-reader-capture", async () => {
      await this.captureAndAnalyze();
    });

    // Listen for configuration changes
    await listen<typeof SCREEN_READER_CONFIG>("screen-reader-config", (event) => {
      Object.assign(SCREEN_READER_CONFIG, event.payload);
    });
  }

  /**
   * Start continuous screen monitoring
   */
  async start(): Promise<void> {
    if (this.isActive) return;

    this.isActive = true;
    console.log("[ScreenReader] Starting continuous monitoring...");

    // Initial capture
    await this.captureAndAnalyze();

    // Set up interval for continuous monitoring
    this.captureInterval = setInterval(async () => {
      if (this.isActive) {
        await this.captureAndAnalyze();
      }
    }, SCREEN_READER_CONFIG.captureIntervalMs);

    emit("screen-reader-started", {});
  }

  /**
   * Stop screen monitoring
   */
  stop(): void {
    this.isActive = false;
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
    }
    console.log("[ScreenReader] Stopped monitoring");
    emit("screen-reader-stopped", {});
  }

  /**
   * Capture screen and analyze
   */
  async captureAndAnalyze(): Promise<ScreenAnalysis | null> {
    try {
      // Capture screen using Tauri command
      const imageBase64 = await invoke<string>("capture_to_base64");

      const capture: ScreenCapture = {
        imageBase64,
        timestamp: Date.now(),
        monitorIndex: 0,
        width: 0,
        height: 0,
      };

      // Analyze the capture
      if (SCREEN_READER_CONFIG.autoAnalyze) {
        const analysis = await this.analyzeCapture(capture);
        this.lastAnalysis = analysis;

        // Emit analysis event
        emit("screen-analysis-complete", analysis);

        // Call callback if set
        if (this.onAnalysisCallback) {
          this.onAnalysisCallback(analysis);
        }

        return analysis;
      }

      return null;
    } catch (error) {
      console.error("[ScreenReader] Capture failed:", error);
      return null;
    }
  }

  /**
   * Analyze captured screen
   */
  private async analyzeCapture(capture: ScreenCapture): Promise<ScreenAnalysis> {
    const analysis: ScreenAnalysis = {
      text: "",
      codeBlocks: [],
      questions: [],
      diagrams: [],
      context: "",
      suggestions: [],
      timestamp: capture.timestamp,
    };

    // Run OCR for text extraction
    if (SCREEN_READER_CONFIG.ocrEnabled) {
      analysis.text = await this.extractTextWithOCR(capture.imageBase64);
    }

    // Run Vision AI for context understanding
    if (SCREEN_READER_CONFIG.visionEnabled) {
      const visionResult = await this.analyzeWithVision(capture.imageBase64);
      analysis.context = visionResult.context;
      analysis.codeBlocks = visionResult.codeBlocks;
      analysis.diagrams = visionResult.diagrams;
    }

    // Detect questions in text
    if (SCREEN_READER_CONFIG.detectQuestions) {
      analysis.questions = this.detectQuestions(analysis.text, analysis.context);
    }

    // Generate suggestions
    analysis.suggestions = await this.generateSuggestions(analysis);

    return analysis;
  }

  /**
   * Extract text using OCR (Tesseract.js)
   */
  private async extractTextWithOCR(imageBase64: string): Promise<string> {
    try {
      // Use Tesseract.js for frontend OCR
      const { data: { text } } = await Tesseract.recognize(
        `data:image/png;base64,${imageBase64}`,
        'eng',
        {
          logger: _m => { }, // Disable logging for cleaner output
          errorHandler: err => console.error("[ScreenReader] Tesseract error:", err)
        }
      );

      return text.trim();
    } catch (error) {
      console.warn("[ScreenReader] OCR failed:", error);
      return "";
    }
  }

  /**
   * Analyze with Vision AI model
   */
  private async analyzeWithVision(imageBase64: string): Promise<{
    context: string;
    codeBlocks: CodeBlock[];
    diagrams: DetectedDiagram[];
  }> {
    try {
      // Use local vision model (LLaVA or Llama Vision)
      const prompt = `Analyze this screen capture. Identify:
1. Any code visible (with language)
2. Any questions being asked
3. Any diagrams or architecture
4. The overall context (interview, IDE, documentation, etc.)

Be concise and structured in your response.`;

      // This will use the configured AI provider
      const analysis = await universalAI.complete(prompt, {
        maxTokens: 500,
        temperature: 0.2,
        image: imageBase64
      });

      // Parse the response
      return this.parseVisionResponse(analysis);
    } catch (error) {
      console.error("[ScreenReader] Vision analysis failed:", error);
      return { context: "", codeBlocks: [], diagrams: [] };
    }
  }

  /**
   * Parse vision model response
   */
  private parseVisionResponse(response: string): {
    context: string;
    codeBlocks: CodeBlock[];
    diagrams: DetectedDiagram[];
  } {
    // Extract code blocks
    const codeBlocks: CodeBlock[] = [];
    const codeRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;
    while ((match = codeRegex.exec(response)) !== null) {
      codeBlocks.push({
        code: match[2],
        language: match[1] || "unknown",
        lineNumbers: { start: 1, end: match[2].split("\n").length },
        hasErrors: false,
      });
    }

    // Extract context
    const context = response.replace(codeRegex, "").trim();

    return { context, codeBlocks, diagrams: [] };
  }

  /**
   * Detect questions in text
   */
  private detectQuestions(text: string, context: string): DetectedQuestion[] {
    const questions: DetectedQuestion[] = [];

    // Question patterns
    const questionPatterns = [
      // Coding questions
      { regex: /(?:write|implement|create|design)\s+(?:a|an)?\s*(?:function|method|algorithm|solution)/i, type: "coding" as const },
      { regex: /(?:find|search|detect|check)\s+(?:the|a|all)?\s*\w+/i, type: "coding" as const },
      { regex: /(?:reverse|sort|merge|split)\s+(?:the|a)?\s*(?:array|list|string|tree)/i, type: "coding" as const },
      { regex: /two\s*sum|three\s*sum|longest\s*(?:substring|subsequence)/i, type: "coding" as const },
      { regex: /(?:binary|linear)\s*search/i, type: "coding" as const },
      { regex: /(?:depth|breadth)\s*first/i, type: "coding" as const },
      { regex: /dynamic\s*programming|dp\s*(?:problem|solution)/i, type: "coding" as const },

      // System design questions
      { regex: /design\s+(?:a|an)?\s*(?:system|service|platform|application)/i, type: "system-design" as const },
      { regex: /(?:scale|scalability|distributed)/i, type: "system-design" as const },
      { regex: /(?:load\s*balancer|cache|database\s*design)/i, type: "system-design" as const },

      // Behavioral questions
      { regex: /tell\s*me\s*about\s*(?:a\s*time|yourself)/i, type: "behavioral" as const },
      { regex: /(?:describe|explain)\s*(?:a\s*situation|how\s*you)/i, type: "behavioral" as const },
    ];

    // Check each pattern
    for (const pattern of questionPatterns) {
      if (pattern.regex.test(text) || pattern.regex.test(context)) {
        const matchText = text.match(pattern.regex)?.[0] || context.match(pattern.regex)?.[0] || "";
        questions.push({
          text: matchText,
          type: pattern.type,
          difficulty: this.inferDifficulty(matchText),
          pattern: this.inferPattern(matchText),
        });
      }
    }

    return questions;
  }

  /**
   * Infer difficulty from question text
   */
  private inferDifficulty(text: string): "easy" | "medium" | "hard" {
    const hardPatterns = /dynamic\s*programming|graph|tree\s*(?:traversal)?|backtracking|trie/i;
    const easyPatterns = /reverse|sum|maximum|minimum|simple|basic/i;

    if (hardPatterns.test(text)) return "hard";
    if (easyPatterns.test(text)) return "easy";
    return "medium";
  }

  /**
   * Infer algorithm pattern from question
   */
  private inferPattern(text: string): string {
    const patterns: Record<string, RegExp> = {
      "Two Pointers": /two\s*(?:pointer|sum)|palindrome|reverse/i,
      "Sliding Window": /sliding\s*window|substring|subarray\s*(?:sum|max)/i,
      "Binary Search": /binary\s*search|sorted\s*array/i,
      "BFS/DFS": /(?:breadth|depth)\s*first|tree\s*traversal|graph/i,
      "Dynamic Programming": /dynamic\s*programming|dp|memoization|longest\s*(?:common|increasing)/i,
      "Hash Map": /hash|frequency|count|two\s*sum/i,
      "Stack/Queue": /stack|queue|parentheses|bracket/i,
      "Recursion": /recursive|recursion|divide\s*and\s*conquer/i,
    };

    for (const [pattern, regex] of Object.entries(patterns)) {
      if (regex.test(text)) return pattern;
    }

    return "Unknown";
  }

  /**
   * Generate suggestions based on analysis
   */
  private async generateSuggestions(analysis: ScreenAnalysis): Promise<string[]> {
    const suggestions: string[] = [];

    // Add suggestions based on detected questions
    for (const question of analysis.questions) {
      if (question.pattern) {
        suggestions.push(`Suggested approach: ${question.pattern}`);
      }
      if (question.difficulty === "hard") {
        suggestions.push("This is a challenging problem. Break it down into smaller parts.");
      }
    }

    // Add code-specific suggestions
    for (const codeBlock of analysis.codeBlocks) {
      if (codeBlock.hasErrors && codeBlock.errorMessage) {
        suggestions.push(`Code issue: ${codeBlock.errorMessage}`);
      }
    }

    return suggestions;
  }

  /**
   * Set callback for analysis results
   */
  onAnalysis(callback: (analysis: ScreenAnalysis) => void): void {
    this.onAnalysisCallback = callback;
  }

  /**
   * Get last analysis
   */
  getLastAnalysis(): ScreenAnalysis | null {
    return this.lastAnalysis;
  }

  /**
   * Check if active
   */
  isMonitoring(): boolean {
    return this.isActive;
  }
}

// Singleton instance
export const screenReader = new ScreenReader();

// Export functions for direct use
export const startScreenReading = () => screenReader.start();
export const stopScreenReading = () => screenReader.stop();
export const captureAndAnalyze = () => screenReader.captureAndAnalyze();
export const getLastAnalysis = () => screenReader.getLastAnalysis();
