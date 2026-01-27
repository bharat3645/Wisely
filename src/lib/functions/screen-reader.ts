
import { invoke } from "@tauri-apps/api/core";
import Tesseract from "tesseract.js";
import { universalAI } from "../providers/universal-ai-provider";

export interface ScreenReaderConfig {
  intervalMs: number;
  autoAnalyze: boolean;
  debug: boolean;
}

export interface ScreenAnalysisResult {
  text: string;
  timestamp: number;
  aiAnalysis?: string;
}

export class ScreenReader {
  private isRunning: boolean = false;
  private timer: number | null = null;
  private config: ScreenReaderConfig = {
    intervalMs: 2000, // Every 2 seconds
    autoAnalyze: false,
    debug: false,
  };
  private lastAnalysis: ScreenAnalysisResult | null = null;

  constructor(config?: Partial<ScreenReaderConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log("[ScreenReader] Started");
    this.loop();
  }

  public stop(): void {
    this.isRunning = false;
    if (this.timer) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    console.log("[ScreenReader] Stopped");
  }

  private async loop(): Promise<void> {
    if (!this.isRunning) return;

    const startTime = Date.now();
    try {
      await this.processFrame();
    } catch (error) {
      console.error("[ScreenReader] Error processing frame:", error);
    }

    const elapsed = Date.now() - startTime;
    const nextTick = Math.max(0, this.config.intervalMs - elapsed);

    if (this.isRunning) {
      this.timer = window.setTimeout(() => this.loop(), nextTick);
    }
  }

  private async processFrame(): Promise<void> {
    // 1. Capture Screen
    let imageBase64: string;
    try {
        // We use the main window capture for now, but ideally this should target the interviewer's screen
        // which might be on a different monitor or window. 
        // Using existing invoke 'capture_to_base64' which captures the current window's monitor or main monitor.
        // Ideally we should allow selecting a monitor.
       imageBase64 = await invoke<string>("capture_to_base64");
    } catch (e) {
        console.error("Failed to capture screen", e);
        return;
    }

    // 2. OCR Extraction
    const { data: { text } } = await Tesseract.recognize(
      `data:image/png;base64,${imageBase64}`,
      'eng',
      { 
        logger: this.config.debug ? m => console.log(m) : undefined,
        // Optimize for speed
        errorHandler: err => console.error(err)
      }
    );

    const cleanText = text.trim();
    if (!cleanText) return;

    // 3. AI Analysis (Optional)
    let aiAnalysis: string | undefined;
    if (this.config.autoAnalyze) {
      // Check if it looks like code or a question
      if (this.detectCodeOrQuestion(cleanText)) {
          aiAnalysis = await this.analyzeWithAI(cleanText);
      }
    }

    this.lastAnalysis = {
      text: cleanText,
      timestamp: Date.now(),
      aiAnalysis
    };

    if (this.config.debug) {
        console.log("[ScreenReader] Result:", this.lastAnalysis);
    }
  }

  private detectCodeOrQuestion(text: string): boolean {
      // Simple heuristics
      const codeKeywords = ["function", "class", "const", "let", "var", "def ", "import ", "public void", "leetcode", "problem"];
      const questionKeywords = ["?", "what is", "how to", "explain"];
      
      const lower = text.toLowerCase();
      return codeKeywords.some(k => lower.includes(k)) || questionKeywords.some(k => lower.includes(k));
  }

  private async analyzeWithAI(text: string): Promise<string> {
      try {
          const prompt = `Analyze this text from an interview screen share. Identify if it is a coding problem, a concept discussion, or code snippet. 
          If it's a LeetCode problem, identify the problem name and suggest the pattern to solve it.
          
          Text:
          """
          ${text.substring(0, 2000)}
          """
          `;
          
          return await universalAI.complete(prompt, { maxTokens: 300 });
      } catch (e) {
          console.error("AI Analysis failed", e);
          return "Analysis failed";
      }
  }

  public getLastResult(): ScreenAnalysisResult | null {
      return this.lastAnalysis;
  }
}

export const screenReader = new ScreenReader();
