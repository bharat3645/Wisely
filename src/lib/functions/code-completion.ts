
import { universalAI } from "@/lib/providers/universal-ai-provider";

export interface CodeAnalysisResult {
    hasSyntaxError: boolean;
    fix?: string;
    canOptimize: boolean;
    optimizedVersion?: string;
    suggestions: string[];
}

export class CodeCompletionAssistant {
    
    async analyzeCode(code: string, language: string): Promise<CodeAnalysisResult> {
        const prompt = `
            Analyze this ${language} code:
            \`\`\`${language}
            ${code}
            \`\`\`
            
            Check for:
            1. Syntax errors
            2. Optimization opportunities (Big O)
            3. Best practices
            
            Return JSON: { "hasSyntaxError": boolean, "fix": string, "canOptimize": boolean, "optimizedVersion": string, "suggestions": string[] }
        `;
        
        try {
            const response = await universalAI.complete(prompt, { maxTokens: 1000 });
            return this.parseResponse(response);
        } catch (e) {
            console.error("Code analysis failed", e);
            return {
                hasSyntaxError: false,
                canOptimize: false,
                suggestions: []
            };
        }
    }
    
    private parseResponse(text: string): CodeAnalysisResult {
        try {
            const match = text.match(/\{[\s\S]*\}/);
            if (match) {
                return JSON.parse(match[0]);
            }
        } catch {
            // ignore
        }
        return {
             hasSyntaxError: false,
             canOptimize: false,
             suggestions: ["Could not parse analysis"]
        };
    }
}

export const codeCompletion = new CodeCompletionAssistant();
