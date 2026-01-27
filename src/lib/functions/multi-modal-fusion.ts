
import { listen, emit } from "@tauri-apps/api/event";
import { ScreenAnalysis } from "./screen-reader.function";
import { conversationIntelligence } from "./conversation-intelligence";

export class MultiModalFusion {
  private isRunning = false;
  private latestScreenContext = "";
  private conversationHistory: any[] = [];
  
  async start() {
    if (this.isRunning) return;
    this.isRunning = true;
    
    // Listen to screen analysis events
    await listen<ScreenAnalysis>("screen-analysis-complete", async (event) => {
        this.latestScreenContext = event.payload.context || "";
        // We could also trigger analysis here if screen changes significantly
    });
    
    // Listen to speech transcription events (assuming this event exists or we create it)
    await listen<{text: string}>("speech-transcription", async (event) => {
        await this.processNewAudio(event.payload.text);
    });
    
    console.log("[MultiModalFusion] Started");
  }
  
  async processNewAudio(text: string) {
      if (!text.trim()) return;
      
      const analysis = await conversationIntelligence.analyzeRealTime(
          text,
          this.latestScreenContext,
          this.conversationHistory
      );
      
      if (analysis.suggestions.length > 0 || analysis.signals.isAskedQuestion) {
          emit("ai-suggestion", analysis);
      }
      
      // Update history
      this.conversationHistory.push({ role: "user", content: text });
      if (analysis.nextMove) {
          this.conversationHistory.push({ role: "assistant", content: analysis.nextMove }); // Simplified
      }
  }
  
  stop() {
      this.isRunning = false;
  }
}

export const multiModalFusion = new MultiModalFusion();
