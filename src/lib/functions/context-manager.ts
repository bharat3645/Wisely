
import { universalAI } from "@/lib/providers/universal-ai-provider";

export interface ContextSummary {
  topic: string;
  keyPoints: string[];
  actionItems: string[];
  lastSummaryTimestamp: number;
}

export class ContextManager {
  private history: any[] = []; // Message[]
  private summary: ContextSummary = {
    topic: "General",
    keyPoints: [],
    actionItems: [],
    lastSummaryTimestamp: Date.now()
  };

  addMessage(role: string, content: string) {
    this.history.push({ role, content, timestamp: Date.now() });
    
    // Auto-summarize every 10 messages
    if (this.history.length % 10 === 0) {
      this.generateSummary();
    }
  }

  async generateSummary() {
    const recentMessages = this.history.slice(-10);
    const text = recentMessages.map(m => `${m.role}: ${m.content}`).join("\n");
    
    const prompt = `
      Analyze this conversation segment:
      ${text}
      
      Extract:
      1. Current topic
      2. Key points discussed (max 3)
      3. Any decisions or action items
      
      Format: JSON
    `;
    
    try {
      const response = await universalAI.complete(prompt, { maxTokens: 500 });
      // Simple parsing (robust parsing would use regex or JSON repair)
      const parsed = this.parseSummary(response);
      if (parsed) {
          this.summary = { ...this.summary, ...parsed, lastSummaryTimestamp: Date.now() };
      }
    } catch (e) {
      console.error("Summary generation failed", e);
    }
  }
  
  private parseSummary(text: string): Partial<ContextSummary> | null {
      try {
          // Attempt to find JSON in the text
          const match = text.match(/\{[\s\S]*\}/);
          if (match) {
              return JSON.parse(match[0]);
          }
      } catch {
          // ignore
      }
      return null;
  }

  getSummary() {
    return this.summary;
  }
}

export const contextManager = new ContextManager();
