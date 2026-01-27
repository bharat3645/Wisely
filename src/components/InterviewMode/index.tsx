/**
 * Interview Mode Component
 * Real-time interview assistance with AI-powered hints and suggestions
 */

import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  CodingKnowledge,
  LEETCODE_PATTERNS,
  COMPANY_PROFILES,
  type LeetCodePattern,
} from "@/lib/knowledge/coding-knowledge";
import {
  screenReader,
  type ScreenAnalysis,
  type DetectedQuestion,
} from "@/lib/functions/screen-reader.function";
import {
  Eye,
  EyeOff,
  Zap,
  Brain,
  Code,
  Building,
  MessageSquare,
  ChevronRight,
  Lightbulb,
  AlertTriangle,
  Shield,
  Play,
  Pause,
  RefreshCw,
} from "lucide-react";

interface InterviewModeProps {
  isVisible?: boolean;
  onClose?: () => void;
}

interface HintCard {
  id: string;
  type: "pattern" | "approach" | "warning" | "tip";
  title: string;
  content: string;
  code?: string;
  timestamp: number;
}

export function InterviewMode({ isVisible = true }: InterviewModeProps) {
  // State
  const [isActive, setIsActive] = useState(false);
  const [isScreenReading, setIsScreenReading] = useState(false);
  const [autoHideEnabled, setAutoHideEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [, setCurrentAnalysis] = useState<ScreenAnalysis | null>(null);
  const [detectedQuestions, setDetectedQuestions] = useState<DetectedQuestion[]>([]);
  const [hints, setHints] = useState<HintCard[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [selectedPattern, setSelectedPattern] = useState<LeetCodePattern | null>(null);

  // Handle screen analysis results
  const handleAnalysis = useCallback((analysis: ScreenAnalysis) => {
    setCurrentAnalysis(analysis);
    
    // Update detected questions
    if (analysis.questions.length > 0) {
      setDetectedQuestions(prev => {
        const newQuestions = analysis.questions.filter(
          q => !prev.some(p => p.text === q.text)
        );
        return [...newQuestions, ...prev].slice(0, 10);
      });
      
      // Generate hints for new questions
      analysis.questions.forEach(question => {
        generateHintsForQuestion(question);
      });
    }
  }, []);

  // Generate hints based on detected question
  const generateHintsForQuestion = useCallback((question: DetectedQuestion) => {
    const newHints: HintCard[] = [];
    
    // Get pattern from knowledge base
    const pattern = CodingKnowledge.getPatternForProblem(question.text);
    if (pattern) {
      setSelectedPattern(pattern);
      
      newHints.push({
        id: `pattern-${Date.now()}`,
        type: "pattern",
        title: `Pattern: ${pattern.name}`,
        content: pattern.description,
        code: pattern.template,
        timestamp: Date.now(),
      });
      
      newHints.push({
        id: `approach-${Date.now()}`,
        type: "approach",
        title: "Suggested Approach",
        content: pattern.tips.join("\n"),
        timestamp: Date.now(),
      });
      
      newHints.push({
        id: `complexity-${Date.now()}`,
        type: "tip",
        title: "Complexity",
        content: `Time: ${pattern.timeComplexity}, Space: ${pattern.spaceComplexity}`,
        timestamp: Date.now(),
      });
    }
    
    // Add difficulty-based hints
    if (question.difficulty === "hard") {
      newHints.push({
        id: `warning-${Date.now()}`,
        type: "warning",
        title: "Challenge Alert",
        content: "This is a hard problem. Break it into smaller subproblems. Consider edge cases early.",
        timestamp: Date.now(),
      });
    }
    
    setHints(prev => [...newHints, ...prev].slice(0, 15));
  }, []);

  // Start/stop interview mode
  const toggleInterviewMode = useCallback(async () => {
    if (!isActive) {
      setIsActive(true);
      
      // Start screen reading
      screenReader.onAnalysis(handleAnalysis);
      await screenReader.start();
      setIsScreenReading(true);
      
      // Start screen share monitoring
      try {
        await invoke("start_screen_share_monitoring", { intervalMs: 2000 });
      } catch (e) {
        console.error("Failed to start screen share monitoring:", e);
      }
      
      // Enable auto-hide
      try {
        await invoke("set_auto_hide_on_share", { enabled: autoHideEnabled });
      } catch (e) {
        console.error("Failed to set auto-hide:", e);
      }
    } else {
      setIsActive(false);
      screenReader.stop();
      setIsScreenReading(false);
    }
  }, [isActive, autoHideEnabled, handleAnalysis]);

  // Listen for screen share changes
  useEffect(() => {
    const unlisten = listen<boolean>("screen-share-changed", (event) => {
      setIsScreenSharing(event.payload);
    });
    
    return () => {
      unlisten.then(fn => fn());
    };
  }, []);

  // Toggle auto-hide
  const toggleAutoHide = useCallback(async (enabled: boolean) => {
    setAutoHideEnabled(enabled);
    try {
      await invoke("set_auto_hide_on_share", { enabled });
    } catch (e) {
      console.error("Failed to toggle auto-hide:", e);
    }
  }, []);

  // Manual capture and analyze
  const manualCapture = useCallback(async () => {
    const analysis = await screenReader.captureAndAnalyze();
    if (analysis) {
      handleAnalysis(analysis);
    }
  }, [handleAnalysis]);

  if (!isVisible) return null;

  return (
    <div className="interview-mode flex flex-col h-full bg-background/95 backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary" />
          <span className="font-semibold">Interview Mode</span>
          {isActive && (
            <Badge variant="default" className="animate-pulse">
              Active
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isScreenSharing && (
            <Badge variant="destructive" className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              Screen Sharing
            </Badge>
          )}
          <Button
            size="sm"
            variant={isActive ? "destructive" : "default"}
            onClick={toggleInterviewMode}
          >
            {isActive ? (
              <>
                <Pause className="w-4 h-4 mr-1" /> Stop
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-1" /> Start
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between p-2 border-b bg-muted/50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm">Auto-hide</span>
            <Switch
              checked={autoHideEnabled}
              onCheckedChange={toggleAutoHide}
            />
          </div>
          <div className="flex items-center gap-2">
            {isScreenReading ? (
              <Eye className="w-4 h-4 text-green-500" />
            ) : (
              <EyeOff className="w-4 h-4 text-muted-foreground" />
            )}
            <span className="text-sm text-muted-foreground">
              {isScreenReading ? "Reading screen" : "Idle"}
            </span>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={manualCapture}>
          <RefreshCw className="w-4 h-4 mr-1" />
          Capture Now
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          {/* Detected Questions */}
          {detectedQuestions.length > 0 && (
            <Card>
              <CardHeader className="py-2 px-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Detected Questions
                </CardTitle>
              </CardHeader>
              <CardContent className="py-2 px-3">
                <div className="space-y-2">
                  {detectedQuestions.slice(0, 3).map((q, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 p-2 rounded bg-muted/50"
                    >
                      <Badge
                        variant={
                          q.type === "coding"
                            ? "default"
                            : q.type === "system-design"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {q.type}
                      </Badge>
                      <span className="text-sm flex-1">{q.text}</span>
                      {q.difficulty && (
                        <Badge
                          variant={
                            q.difficulty === "hard"
                              ? "destructive"
                              : q.difficulty === "medium"
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {q.difficulty}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pattern Suggestions */}
          {selectedPattern && (
            <Card className="border-primary/50">
              <CardHeader className="py-2 px-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  Suggested Pattern: {selectedPattern.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="py-2 px-3">
                <p className="text-sm text-muted-foreground mb-2">
                  {selectedPattern.description}
                </p>
                <div className="flex gap-2 mb-2">
                  <Badge variant="outline">
                    Time: {selectedPattern.timeComplexity}
                  </Badge>
                  <Badge variant="outline">
                    Space: {selectedPattern.spaceComplexity}
                  </Badge>
                </div>
                <div className="bg-muted rounded p-2 text-xs font-mono overflow-x-auto">
                  <pre>{selectedPattern.template}</pre>
                </div>
                <div className="mt-2">
                  <span className="text-xs text-muted-foreground">
                    Tips: {selectedPattern.tips.slice(0, 2).join(" | ")}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Hints */}
          {hints.length > 0 && (
            <Card>
              <CardHeader className="py-2 px-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" />
                  Quick Hints
                </CardTitle>
              </CardHeader>
              <CardContent className="py-2 px-3">
                <div className="space-y-2">
                  {hints.slice(0, 5).map((hint) => (
                    <div
                      key={hint.id}
                      className={`p-2 rounded text-sm ${
                        hint.type === "warning"
                          ? "bg-destructive/10 border-destructive/20 border"
                          : hint.type === "pattern"
                          ? "bg-primary/10 border-primary/20 border"
                          : "bg-muted"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-medium">
                        {hint.type === "warning" && (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {hint.type === "pattern" && <Code className="w-3 h-3" />}
                        {hint.type === "tip" && <Zap className="w-3 h-3" />}
                        {hint.title}
                      </div>
                      <p className="text-muted-foreground text-xs mt-1">
                        {hint.content}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pattern Quick Reference */}
          <Card>
            <CardHeader className="py-2 px-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Pattern Quick Reference
              </CardTitle>
            </CardHeader>
            <CardContent className="py-2 px-3">
              <div className="grid grid-cols-2 gap-1">
                {Object.entries(LEETCODE_PATTERNS)
                  .slice(0, 8)
                  .map(([key, pattern]) => (
                    <Button
                      key={key}
                      variant="ghost"
                      size="sm"
                      className="justify-start text-xs h-7"
                      onClick={() => setSelectedPattern(pattern)}
                    >
                      <ChevronRight className="w-3 h-3 mr-1" />
                      {pattern.name}
                    </Button>
                  ))}
              </div>
            </CardContent>
          </Card>

          {/* Company Profiles */}
          <Card>
            <CardHeader className="py-2 px-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Building className="w-4 h-4" />
                Company Prep
              </CardTitle>
            </CardHeader>
            <CardContent className="py-2 px-3">
              <div className="flex flex-wrap gap-1">
                {Object.entries(COMPANY_PROFILES).map(([key, company]) => (
                  <Badge
                    key={key}
                    variant={selectedCompany === key ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setSelectedCompany(key)}
                  >
                    {company.name}
                  </Badge>
                ))}
              </div>
              {selectedCompany && COMPANY_PROFILES[selectedCompany] && (
                <div className="mt-2 p-2 bg-muted rounded text-xs">
                  <p className="font-medium">
                    {COMPANY_PROFILES[selectedCompany].interviewStyle}
                  </p>
                  <p className="text-muted-foreground mt-1">
                    Focus: {COMPANY_PROFILES[selectedCompany].focusAreas.join(", ")}
                  </p>
                  <p className="text-muted-foreground">
                    Behavioral: {COMPANY_PROFILES[selectedCompany].behavioralFocus.slice(0, 3).join(", ")}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Empty State */}
          {!isActive && hints.length === 0 && detectedQuestions.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Brain className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">
                Start Interview Mode to get real-time assistance
              </p>
              <p className="text-xs mt-1">
                I'll analyze your screen and provide hints automatically
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

export default InterviewMode;
