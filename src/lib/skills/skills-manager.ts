/**
 * Skills System (ClawdBot/Moltbot-inspired)
 * Extensible skill architecture for AI assistant capabilities
 * 
 * Features:
 * - Modular skill registration
 * - Skill discovery and loading
 * - Context-aware skill activation
 * - Interview-specific skills
 */

import { invoke } from "@tauri-apps/api/core";

// ============================================
// SKILL TYPES
// ============================================

export interface SkillContext {
  userQuery: string;
  screenContent?: string;
  conversationHistory: Message[];
  detectedIntent?: string;
  metadata?: Record<string, unknown>;
}

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
}

export interface SkillResult {
  success: boolean;
  response?: string;
  data?: unknown;
  suggestions?: string[];
  actions?: SkillAction[];
  error?: string;
}

export interface SkillAction {
  type: "copy" | "insert" | "execute" | "navigate" | "speak";
  payload: unknown;
  label: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  triggers: SkillTrigger[];
  execute: (context: SkillContext) => Promise<SkillResult>;
  priority: number;
  enabled: boolean;
}

export interface SkillTrigger {
  type: "keyword" | "regex" | "intent" | "context" | "always";
  pattern: string | RegExp;
  confidence?: number;
}

// ============================================
// BUILT-IN SKILLS
// ============================================

const leetcodePatternSkill: Skill = {
  id: "leetcode-pattern",
  name: "LeetCode Pattern Detector",
  description: "Detects coding patterns and suggests optimal approaches",
  version: "1.0.0",
  author: "Pluely",
  priority: 10,
  enabled: true,
  triggers: [
    { type: "keyword", pattern: "two sum" },
    { type: "keyword", pattern: "binary search" },
    { type: "keyword", pattern: "sliding window" },
    { type: "keyword", pattern: "dynamic programming" },
    { type: "keyword", pattern: "dfs" },
    { type: "keyword", pattern: "bfs" },
    { type: "regex", pattern: /leetcode|coding\s*interview|algorithm/i },
  ],
  execute: async (context: SkillContext): Promise<SkillResult> => {
    const query = context.userQuery.toLowerCase();
    
    const patterns: Record<string, { approach: string; complexity: string; template: string }> = {
      "two sum": {
        approach: "Use a hash map to store complements. O(n) time, O(n) space.",
        complexity: "Time: O(n), Space: O(n)",
        template: `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []`
      },
      "binary search": {
        approach: "Divide and conquer on sorted array. O(log n) time.",
        complexity: "Time: O(log n), Space: O(1)",
        template: `def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = left + (right - left) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`
      },
      "sliding window": {
        approach: "Maintain a window that expands/shrinks. O(n) time.",
        complexity: "Time: O(n), Space: O(k)",
        template: `def sliding_window(s, k):
    window = {}
    left = result = 0
    for right in range(len(s)):
        window[s[right]] = window.get(s[right], 0) + 1
        while len(window) > k:
            window[s[left]] -= 1
            if window[s[left]] == 0:
                del window[s[left]]
            left += 1
        result = max(result, right - left + 1)
    return result`
      },
      "dynamic programming": {
        approach: "Break into subproblems, memoize results. Often O(n) or O(n²).",
        complexity: "Time: varies, Space: O(n) to O(n²)",
        template: `def dp_solution(n):
    dp = [0] * (n + 1)
    dp[0] = 1  # base case
    for i in range(1, n + 1):
        dp[i] = dp[i-1] + dp[i-2] if i > 1 else dp[i-1]
    return dp[n]`
      }
    };

    for (const [pattern, info] of Object.entries(patterns)) {
      if (query.includes(pattern)) {
        return {
          success: true,
          response: `**${pattern.toUpperCase()}**\n\n${info.approach}\n\n**Complexity:** ${info.complexity}\n\n\`\`\`python\n${info.template}\n\`\`\``,
          suggestions: [
            "Would you like more examples?",
            "Need help with edge cases?",
            "Want to see the iterative version?"
          ],
          actions: [
            { type: "copy", payload: info.template, label: "Copy Template" }
          ]
        };
      }
    }

    return { success: false };
  }
};

const systemDesignSkill: Skill = {
  id: "system-design",
  name: "System Design Helper",
  description: "Provides system design patterns and architecture guidance",
  version: "1.0.0",
  author: "Pluely",
  priority: 9,
  enabled: true,
  triggers: [
    { type: "keyword", pattern: "design a system" },
    { type: "keyword", pattern: "system design" },
    { type: "keyword", pattern: "scalability" },
    { type: "regex", pattern: /design\s+(a|the)\s+\w+\s+(system|service|platform)/i },
  ],
  execute: async (context: SkillContext): Promise<SkillResult> => {
    const query = context.userQuery.toLowerCase();
    
    const components = [
      "1. **Clarify Requirements** - Functional vs non-functional",
      "2. **Estimate Scale** - Users, QPS, data size",
      "3. **High-Level Design** - Core components",
      "4. **Deep Dive** - Database, caching, queues",
      "5. **Address Bottlenecks** - Scaling strategies"
    ];

    let specificAdvice = "";
    
    if (query.includes("url shortener")) {
      specificAdvice = `
**URL Shortener Design:**
- **Encoding:** Base62 (a-zA-Z0-9) for short codes
- **Database:** Key-value store (Redis) + persistent (PostgreSQL)
- **Scale:** 100M URLs = ~7 char codes, 62^7 = 3.5 trillion combinations
- **Caching:** Hot URLs in Redis, 80/20 rule
- **Analytics:** Async event queue for click tracking`;
    } else if (query.includes("chat") || query.includes("messaging")) {
      specificAdvice = `
**Chat System Design:**
- **Connections:** WebSocket for real-time
- **Message Queue:** Kafka for reliability
- **Storage:** Cassandra for messages, Redis for presence
- **Scaling:** Shard by conversation ID
- **Delivery:** At-least-once with client ACKs`;
    }

    return {
      success: true,
      response: `**System Design Framework:**\n\n${components.join("\n")}${specificAdvice}`,
      suggestions: [
        "Need database schema?",
        "Want to discuss caching strategy?",
        "Should we calculate capacity?"
      ]
    };
  }
};

const behavioralInterviewSkill: Skill = {
  id: "behavioral-interview",
  name: "Behavioral Interview Coach",
  description: "Helps structure behavioral interview responses using STAR method",
  version: "1.0.0",
  author: "Pluely",
  priority: 8,
  enabled: true,
  triggers: [
    { type: "keyword", pattern: "tell me about a time" },
    { type: "keyword", pattern: "describe a situation" },
    { type: "keyword", pattern: "behavioral" },
    { type: "regex", pattern: /star\s*method/i },
  ],
  execute: async (_context: SkillContext): Promise<SkillResult> => {
    return {
      success: true,
      response: `**STAR Method Framework:**

**S**ituation - Set the scene (1-2 sentences)
- When/where did this happen?
- What was the context?

**T**ask - Your responsibility (1-2 sentences)
- What was your specific role?
- What was expected of you?

**A**ction - What YOU did (3-4 sentences)
- Use "I" not "we"
- Be specific about your actions
- Show your thought process

**R**esult - The outcome (1-2 sentences)
- Quantify if possible
- What did you learn?

**Example Structure:**
"In my previous role at [Company], we faced [Situation]. As the [Role], I was responsible for [Task]. I decided to [Action 1], then [Action 2], and [Action 3]. As a result, [positive outcome with metrics]."`,
      suggestions: [
        "Want to practice a specific question?",
        "Need help with leadership examples?",
        "Should we discuss conflict resolution?"
      ]
    };
  }
};

const codeDebugSkill: Skill = {
  id: "code-debug",
  name: "Code Debugger",
  description: "Analyzes code for common bugs and issues",
  version: "1.0.0",
  author: "Pluely",
  priority: 7,
  enabled: true,
  triggers: [
    { type: "keyword", pattern: "bug" },
    { type: "keyword", pattern: "error" },
    { type: "keyword", pattern: "not working" },
    { type: "keyword", pattern: "debug" },
    { type: "regex", pattern: /fix\s+(this|my|the)\s+code/i },
  ],
  execute: async (_context: SkillContext): Promise<SkillResult> => {
    const commonIssues = [
      "**Off-by-one errors** - Check loop bounds (< vs <=)",
      "**Null/undefined checks** - Validate inputs",
      "**Edge cases** - Empty arrays, single elements",
      "**Integer overflow** - Use long/BigInt for large numbers",
      "**String immutability** - Strings create new objects",
      "**Reference vs Value** - Deep copy for objects/arrays"
    ];

    return {
      success: true,
      response: `**Common Bug Checklist:**\n\n${commonIssues.join("\n")}\n\n**Debugging Steps:**\n1. Add print/console.log at key points\n2. Check boundary conditions\n3. Verify loop invariants\n4. Test with minimal input\n5. Use debugger breakpoints`,
      suggestions: [
        "Paste your code for specific analysis",
        "What error message are you seeing?",
        "What's the expected vs actual output?"
      ]
    };
  }
};

const quickFactSkill: Skill = {
  id: "quick-fact",
  name: "Quick Facts",
  description: "Provides instant answers to common technical questions",
  version: "1.0.0",
  author: "Pluely",
  priority: 5,
  enabled: true,
  triggers: [
    { type: "keyword", pattern: "what is" },
    { type: "keyword", pattern: "difference between" },
    { type: "keyword", pattern: "time complexity" },
    { type: "keyword", pattern: "big o" },
  ],
  execute: async (context: SkillContext): Promise<SkillResult> => {
    const query = context.userQuery.toLowerCase();

    const facts: Record<string, string> = {
      "array vs linked list": "Array: O(1) access, O(n) insert. LinkedList: O(n) access, O(1) insert at known position.",
      "stack vs queue": "Stack: LIFO (Last In First Out). Queue: FIFO (First In First Out).",
      "bfs vs dfs": "BFS: Level-by-level, queue, shortest path. DFS: Deep first, stack/recursion, backtracking.",
      "tcp vs udp": "TCP: Reliable, ordered, connection-based. UDP: Fast, no guarantees, connectionless.",
      "sql vs nosql": "SQL: Structured, ACID, relational. NoSQL: Flexible schema, horizontal scaling, eventual consistency."
    };

    for (const [key, value] of Object.entries(facts)) {
      if (query.includes(key)) {
        return {
          success: true,
          response: `**${key.toUpperCase()}**\n\n${value}`
        };
      }
    }

    return { success: false };
  }
};

// ============================================
// SKILLS MANAGER
// ============================================

export class SkillsManager {
  private skills: Map<string, Skill> = new Map();
  private activeSkills: Set<string> = new Set();

  constructor() {
    // Register built-in skills
    this.registerSkill(leetcodePatternSkill);
    this.registerSkill(systemDesignSkill);
    this.registerSkill(behavioralInterviewSkill);
    this.registerSkill(codeDebugSkill);
    this.registerSkill(quickFactSkill);
  }

  /**
   * Register a new skill
   */
  registerSkill(skill: Skill): void {
    this.skills.set(skill.id, skill);
    if (skill.enabled) {
      this.activeSkills.add(skill.id);
    }
    console.log(`[Skills] Registered: ${skill.name}`);
  }

  /**
   * Unregister a skill
   */
  unregisterSkill(skillId: string): void {
    this.skills.delete(skillId);
    this.activeSkills.delete(skillId);
  }

  /**
   * Enable/disable a skill
   */
  toggleSkill(skillId: string, enabled: boolean): void {
    const skill = this.skills.get(skillId);
    if (skill) {
      skill.enabled = enabled;
      if (enabled) {
        this.activeSkills.add(skillId);
      } else {
        this.activeSkills.delete(skillId);
      }
    }
  }

  /**
   * Find matching skills for a query
   */
  findMatchingSkills(context: SkillContext): Skill[] {
    const matching: Skill[] = [];

    for (const skillId of this.activeSkills) {
      const skill = this.skills.get(skillId);
      if (!skill) continue;

      for (const trigger of skill.triggers) {
        let matches = false;

        switch (trigger.type) {
          case "keyword":
            matches = context.userQuery.toLowerCase().includes(trigger.pattern as string);
            break;
          case "regex":
            matches = (trigger.pattern as RegExp).test(context.userQuery);
            break;
          case "always":
            matches = true;
            break;
        }

        if (matches) {
          matching.push(skill);
          break;
        }
      }
    }

    // Sort by priority (higher first)
    return matching.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Execute the best matching skill
   */
  async executeMatchingSkill(context: SkillContext): Promise<SkillResult | null> {
    const matching = this.findMatchingSkills(context);
    
    if (matching.length === 0) {
      return null;
    }

    // Try skills in priority order until one succeeds
    for (const skill of matching) {
      try {
        const result = await skill.execute(context);
        if (result.success) {
          console.log(`[Skills] Executed: ${skill.name}`);
          return result;
        }
      } catch (error) {
        console.error(`[Skills] Error in ${skill.name}:`, error);
      }
    }

    return null;
  }

  /**
   * Get all registered skills
   */
  getAllSkills(): Skill[] {
    return Array.from(this.skills.values());
  }

  /**
   * Get active skills
   */
  getActiveSkills(): Skill[] {
    return Array.from(this.activeSkills)
      .map(id => this.skills.get(id))
      .filter((s): s is Skill => s !== undefined);
  }

  /**
   * Load skills from external directory (ClawdHub-style)
   */
  async loadExternalSkills(directory: string): Promise<void> {
    try {
      const skills = await invoke<string[]>("list_skill_files", { directory });
      console.log(`[Skills] Found ${skills.length} external skills`);
      // Skills would be loaded and registered here
    } catch (error) {
      console.warn("[Skills] Could not load external skills:", error);
    }
  }
}

// Singleton instance
export const skillsManager = new SkillsManager();

// Export convenience functions
export const executeSkill = (context: SkillContext) => skillsManager.executeMatchingSkill(context);
export const getAllSkills = () => skillsManager.getAllSkills();
export const toggleSkill = (id: string, enabled: boolean) => skillsManager.toggleSkill(id, enabled);
