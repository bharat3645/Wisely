import { universalAI } from "@/lib/providers/universal-ai-provider";
import { invoke } from "@tauri-apps/api/core";

export interface ConversationSignal {
  isAskedQuestion: boolean;
  needsClarification: boolean;
  isStuck: boolean;
  topicShift: boolean;
  interviewerWaiting: boolean;
}

export interface ConversationAnalysis {
  signals: ConversationSignal;
  suggestions: string[];
  nextMove?: string;
  topic?: string;
}

export class ConversationIntelligence {
  private silenceThresholdMs = 5000;
  private lastSpeechTimestamp = Date.now();
  private currentTopic = "general";

  updateLastSpeechTimestamp() {
    this.lastSpeechTimestamp = Date.now();
  }

  async analyzeRealTime(
    audioTranscript: string,
    screenContext: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    conversationHistory: any[] 
  ): Promise<ConversationAnalysis> {
    
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _ignore = invoke; // Keep invoke import for future use if needed

    const signals = {
      isAskedQuestion: this.detectQuestion(audioTranscript),
      needsClarification: this.detectUncertainty(audioTranscript),
      isStuck: this.detectSilence(),
      topicShift: this.detectTopicChange(audioTranscript),
      interviewerWaiting: this.detectPause(audioTranscript),
    };

    let suggestions: string[] = [];
    let nextMove: string | undefined;

    if (signals.isAskedQuestion) {
      // If a question is asked, generate an answer using the screen context
      nextMove = "Answer the question";
      suggestions = await this.generateAnswerSuggestions(audioTranscript, screenContext);
    } else if (signals.isStuck) {
      nextMove = "Ask for a hint or clarification";
      suggestions = await this.generateHints(screenContext);
    } else if (signals.needsClarification) {
      nextMove = "Clarify understanding";
      suggestions = ["Could you clarify what you mean by...", "Are we assuming that..."];
    }

    return {
      signals,
      suggestions,
      nextMove,
      topic: this.currentTopic,
    };
  }

  private detectQuestion(text: string): boolean {
    const questionIndicators = [
      "?", 
      "what", "how", "why", "can you", "could you", "explain", "describe", 
      "solve", "implement", "calculate"
    ];
    const lowerText = text.toLowerCase();
    // Simple heuristic: ends with ? or starts/contains question words close to start
    if (text.trim().endsWith("?")) return true;
    return questionIndicators.some(indicator => lowerText.includes(indicator) && lowerText.indexOf(indicator) < 20);
  }

  private detectUncertainty(text: string): boolean {
    const uncertaintyIndicators = ["umm", "uh", "unsure", "maybe", "confused", "don't know", "not sure"];
    return uncertaintyIndicators.some(indicator => text.toLowerCase().includes(indicator));
  }

  private detectSilence(): boolean {
    return (Date.now() - this.lastSpeechTimestamp) > this.silenceThresholdMs;
  }

  private detectTopicChange(text: string): boolean {
    // This would ideally use an LLM or keyword extraction to compare with currentTopic
    // For now, simple keyword matching against known topics
    const topics = ["system design", "coding", "behavioral", "database", "api", "frontend", "backend"];
    const lowerText = text.toLowerCase();
    for (const topic of topics) {
      if (lowerText.includes(topic) && topic !== this.currentTopic) {
        this.currentTopic = topic;
        return true;
      }
    }
    return false;
  }

  private detectPause(text: string): boolean {
    // If transcript is empty or ends with a pause indicator (if provided by STT)
    return text.trim().length === 0 || (Date.now() - this.lastSpeechTimestamp) > 2000;
  }

  private async generateAnswerSuggestions(question: string, context: string): Promise<string[]> {
    try {
      // Use the fast model for quick suggestions
      const prompt = `
        Context: ${context}
        Question: ${question}
        
        Provide 3 brief, bullet-point suggestions for how to answer this interview question. 
        Focus on key concepts and structure.
      `;
      
      const response = await universalAI.complete(prompt, {
        maxTokens: 200,
        temperature: 0.7
      });

      return response.split("\n").filter((line: any) => line.trim().startsWith("-") || line.trim().startsWith("*")).map((line: any) => line.replace(/^[-*]\s*/, ""));
    } catch (e) {
      console.error("Failed to generate answer suggestions", e);
      return ["Listen carefully", "Clarify the requirements", "State your assumptions"];
    }
  }

  private async generateHints(context: string): Promise<string[]> {
     try {
      const prompt = `
        Context: ${context}
        User seems stuck. Provide 3 subtle hints to help them move forward without giving the answer away directly.
      `;
      
      const response = await universalAI.complete(prompt, {
        maxTokens: 150,
        temperature: 0.7
      });

      return response.split("\n").filter((line: any) => line.trim().startsWith("-") || line.trim().startsWith("*")).map((line: any) => line.replace(/^[-*]\s*/, ""));
    } catch (e) {
      console.error("Failed to generate hints", e);
      return ["Break the problem down", "Consider edge cases", "Review the constraints"];
    }
  }
}

export const conversationIntelligence = new ConversationIntelligence();