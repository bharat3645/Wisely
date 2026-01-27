/**
 * Coding Interview Expert Knowledge Base
 * Comprehensive LeetCode patterns, algorithms, and FAANG interview preparation
 */

// ============================================
// LEETCODE PATTERNS
// ============================================

export interface LeetCodePattern {
  name: string;
  description: string;
  whenToUse: string[];
  timeComplexity: string;
  spaceComplexity: string;
  template: string;
  examples: number[]; // LeetCode problem numbers
  tips: string[];
}

export const LEETCODE_PATTERNS: Record<string, LeetCodePattern> = {
  twoPointers: {
    name: "Two Pointers",
    description: "Use two pointers to traverse array from different positions",
    whenToUse: [
      "Sorted array problems",
      "Find pair with target sum",
      "Remove duplicates in-place",
      "Palindrome checking",
      "Container with most water",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    template: `def two_pointers(arr, target):
    left, right = 0, len(arr) - 1
    while left < right:
        current = arr[left] + arr[right]
        if current == target:
            return [left, right]
        elif current < target:
            left += 1
        else:
            right -= 1
    return [-1, -1]`,
    examples: [1, 15, 167, 344, 11, 42],
    tips: [
      "Start pointers at opposite ends for sorted arrays",
      "Move pointer based on comparison with target",
      "Good for O(1) space requirement",
    ],
  },

  slidingWindow: {
    name: "Sliding Window",
    description: "Maintain a window that slides through the array",
    whenToUse: [
      "Substring problems",
      "Subarray with given sum",
      "Maximum/minimum in window",
      "Longest substring with K distinct chars",
      "Fixed or variable size windows",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(k) where k is window size or unique elements",
    template: `def sliding_window(s, k):
    window = {}
    left = 0
    result = 0
    
    for right in range(len(s)):
        # Expand window
        window[s[right]] = window.get(s[right], 0) + 1
        
        # Shrink window if needed
        while len(window) > k:
            window[s[left]] -= 1
            if window[s[left]] == 0:
                del window[s[left]]
            left += 1
        
        result = max(result, right - left + 1)
    
    return result`,
    examples: [3, 76, 209, 424, 567, 438],
    tips: [
      "Use hash map to track window contents",
      "Expand right, shrink left",
      "Track window state incrementally",
    ],
  },

  binarySearch: {
    name: "Binary Search",
    description: "Divide and conquer on sorted data",
    whenToUse: [
      "Sorted array search",
      "Find boundary/threshold",
      "Rotated sorted array",
      "Search in matrix",
      "Minimize/maximize problems",
    ],
    timeComplexity: "O(log n)",
    spaceComplexity: "O(1) iterative, O(log n) recursive",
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
    
    return -1  # or left for insertion point`,
    examples: [33, 34, 35, 74, 153, 162],
    tips: [
      "Use left + (right - left) // 2 to avoid overflow",
      "Consider edge cases: empty array, single element",
      "For boundary search, think about what to return when not found",
    ],
  },

  dfs: {
    name: "Depth-First Search (DFS)",
    description: "Explore as deep as possible before backtracking",
    whenToUse: [
      "Tree traversal",
      "Graph exploration",
      "Path finding",
      "Backtracking problems",
      "Connected components",
    ],
    timeComplexity: "O(V + E) for graphs, O(n) for trees",
    spaceComplexity: "O(h) where h is height/depth",
    template: `def dfs(root):
    if not root:
        return
    
    # Process current node
    result.append(root.val)
    
    # Recurse on children
    dfs(root.left)
    dfs(root.right)

# Iterative version
def dfs_iterative(root):
    if not root:
        return []
    
    stack = [root]
    result = []
    
    while stack:
        node = stack.pop()
        result.append(node.val)
        
        if node.right:
            stack.append(node.right)
        if node.left:
            stack.append(node.left)
    
    return result`,
    examples: [94, 104, 110, 112, 200, 695],
    tips: [
      "Use stack for iterative DFS",
      "Mark visited nodes in graphs",
      "Consider pre-order, in-order, post-order for trees",
    ],
  },

  bfs: {
    name: "Breadth-First Search (BFS)",
    description: "Explore level by level",
    whenToUse: [
      "Shortest path in unweighted graph",
      "Level-order traversal",
      "Minimum steps problems",
      "Nearest neighbor",
      "Multi-source BFS",
    ],
    timeComplexity: "O(V + E)",
    spaceComplexity: "O(V)",
    template: `from collections import deque

def bfs(root):
    if not root:
        return []
    
    queue = deque([root])
    result = []
    
    while queue:
        level_size = len(queue)
        level = []
        
        for _ in range(level_size):
            node = queue.popleft()
            level.append(node.val)
            
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        
        result.append(level)
    
    return result`,
    examples: [102, 103, 107, 199, 542, 994],
    tips: [
      "Use deque for O(1) popleft",
      "Process level by level for level-order",
      "Track distance/steps if needed",
    ],
  },

  dynamicProgramming: {
    name: "Dynamic Programming",
    description: "Break problem into overlapping subproblems",
    whenToUse: [
      "Optimization problems",
      "Counting problems",
      "Decision problems",
      "Overlapping subproblems",
      "Optimal substructure",
    ],
    timeComplexity: "Varies, typically O(n) to O(n²)",
    spaceComplexity: "O(n) to O(n²), can often optimize to O(1) or O(n)",
    template: `# 1D DP
def dp_1d(n):
    dp = [0] * (n + 1)
    dp[0] = 1  # base case
    
    for i in range(1, n + 1):
        dp[i] = dp[i-1] + dp[i-2]  # recurrence
    
    return dp[n]

# 2D DP
def dp_2d(m, n):
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            dp[i][j] = dp[i-1][j] + dp[i][j-1]
    
    return dp[m][n]`,
    examples: [70, 322, 518, 1143, 300, 72],
    tips: [
      "Identify subproblems and recurrence relation",
      "Start with recursive + memoization",
      "Convert to bottom-up for space optimization",
      "Look for space optimization opportunities",
    ],
  },

  backtracking: {
    name: "Backtracking",
    description: "Try all possibilities and backtrack on invalid paths",
    whenToUse: [
      "Generate all combinations/permutations",
      "Constraint satisfaction",
      "Sudoku, N-Queens",
      "Path finding with constraints",
      "Subset generation",
    ],
    timeComplexity: "Exponential, typically O(2^n) or O(n!)",
    spaceComplexity: "O(n) for recursion stack",
    template: `def backtrack(candidates, path, result, start):
    if is_valid_solution(path):
        result.append(path[:])
        return
    
    for i in range(start, len(candidates)):
        # Skip duplicates if needed
        if i > start and candidates[i] == candidates[i-1]:
            continue
        
        # Make choice
        path.append(candidates[i])
        
        # Recurse
        backtrack(candidates, path, result, i + 1)
        
        # Undo choice (backtrack)
        path.pop()`,
    examples: [17, 22, 39, 46, 51, 78],
    tips: [
      "Think about what constitutes a valid solution",
      "Prune early to avoid unnecessary exploration",
      "Sort input to handle duplicates easily",
    ],
  },

  hashMap: {
    name: "Hash Map / Set",
    description: "Use hash table for O(1) lookup",
    whenToUse: [
      "Two Sum pattern",
      "Counting frequency",
      "Finding duplicates",
      "Grouping elements",
      "Caching/memoization",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    template: `def two_sum(nums, target):
    seen = {}
    
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    
    return []

def group_anagrams(strs):
    groups = {}
    
    for s in strs:
        key = tuple(sorted(s))
        if key not in groups:
            groups[key] = []
        groups[key].append(s)
    
    return list(groups.values())`,
    examples: [1, 49, 128, 217, 347, 560],
    tips: [
      "Consider what to use as key",
      "Handle collisions in design",
      "Use defaultdict for cleaner code",
    ],
  },

  heap: {
    name: "Heap / Priority Queue",
    description: "Maintain min/max element efficiently",
    whenToUse: [
      "K largest/smallest elements",
      "Merge K sorted lists",
      "Running median",
      "Task scheduling",
      "Dijkstra's algorithm",
    ],
    timeComplexity: "O(log n) for insert/extract, O(n log k) for k elements",
    spaceComplexity: "O(k)",
    template: `import heapq

def k_largest(nums, k):
    # Min heap of size k
    heap = []
    
    for num in nums:
        heapq.heappush(heap, num)
        if len(heap) > k:
            heapq.heappop(heap)
    
    return heap

def merge_k_lists(lists):
    heap = []
    
    for i, lst in enumerate(lists):
        if lst:
            heapq.heappush(heap, (lst[0], i, 0))
    
    result = []
    while heap:
        val, list_idx, elem_idx = heapq.heappop(heap)
        result.append(val)
        
        if elem_idx + 1 < len(lists[list_idx]):
            next_val = lists[list_idx][elem_idx + 1]
            heapq.heappush(heap, (next_val, list_idx, elem_idx + 1))
    
    return result`,
    examples: [23, 215, 295, 347, 373, 703],
    tips: [
      "Python heapq is min-heap; negate for max-heap",
      "Use tuple for custom comparison",
      "Consider heap size vs total elements",
    ],
  },

  trie: {
    name: "Trie (Prefix Tree)",
    description: "Tree structure for string prefixes",
    whenToUse: [
      "Autocomplete",
      "Spell checker",
      "Word search",
      "Prefix matching",
      "IP routing",
    ],
    timeComplexity: "O(m) where m is word length",
    spaceComplexity: "O(n * m) for n words of avg length m",
    template: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False

class Trie:
    def __init__(self):
        self.root = TrieNode()
    
    def insert(self, word):
        node = self.root
        for char in word:
            if char not in node.children:
                node.children[char] = TrieNode()
            node = node.children[char]
        node.is_end = True
    
    def search(self, word):
        node = self.root
        for char in word:
            if char not in node.children:
                return False
            node = node.children[char]
        return node.is_end
    
    def starts_with(self, prefix):
        node = self.root
        for char in prefix:
            if char not in node.children:
                return False
            node = node.children[char]
        return True`,
    examples: [208, 211, 212, 648, 677, 720],
    tips: [
      "Each node has up to 26 children (for lowercase)",
      "Mark word endings explicitly",
      "Can optimize space with compressed tries",
    ],
  },

  unionFind: {
    name: "Union-Find (Disjoint Set)",
    description: "Track connected components efficiently",
    whenToUse: [
      "Connected components",
      "Cycle detection",
      "Kruskal's MST",
      "Dynamic connectivity",
      "Grouping problems",
    ],
    timeComplexity: "O(α(n)) ≈ O(1) amortized with path compression",
    spaceComplexity: "O(n)",
    template: `class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n
        self.count = n
    
    def find(self, x):
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])  # Path compression
        return self.parent[x]
    
    def union(self, x, y):
        px, py = self.find(x), self.find(y)
        if px == py:
            return False
        
        # Union by rank
        if self.rank[px] < self.rank[py]:
            px, py = py, px
        self.parent[py] = px
        if self.rank[px] == self.rank[py]:
            self.rank[px] += 1
        
        self.count -= 1
        return True`,
    examples: [200, 547, 684, 721, 990, 1319],
    tips: [
      "Always use path compression",
      "Union by rank/size for balance",
      "Count tracks number of components",
    ],
  },

  monoticStack: {
    name: "Monotonic Stack",
    description: "Stack maintaining monotonic order",
    whenToUse: [
      "Next greater/smaller element",
      "Stock span problem",
      "Largest rectangle in histogram",
      "Trapping rain water",
      "Daily temperatures",
    ],
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    template: `def next_greater_element(nums):
    n = len(nums)
    result = [-1] * n
    stack = []  # stores indices
    
    for i in range(n):
        while stack and nums[i] > nums[stack[-1]]:
            idx = stack.pop()
            result[idx] = nums[i]
        stack.append(i)
    
    return result`,
    examples: [42, 84, 496, 503, 739, 901],
    tips: [
      "Stack stores indices, not values",
      "Think about what invariant to maintain",
      "Process elements as they're popped",
    ],
  },

  graph: {
    name: "Graph Algorithms",
    description: "Common graph traversal and algorithms",
    whenToUse: [
      "Shortest path (Dijkstra, Bellman-Ford)",
      "Minimum spanning tree",
      "Topological sort",
      "Cycle detection",
      "Strongly connected components",
    ],
    timeComplexity: "Varies by algorithm",
    spaceComplexity: "O(V + E)",
    template: `# Dijkstra's Algorithm
import heapq

def dijkstra(graph, start):
    distances = {node: float('inf') for node in graph}
    distances[start] = 0
    pq = [(0, start)]
    
    while pq:
        dist, node = heapq.heappop(pq)
        
        if dist > distances[node]:
            continue
        
        for neighbor, weight in graph[node]:
            new_dist = dist + weight
            if new_dist < distances[neighbor]:
                distances[neighbor] = new_dist
                heapq.heappush(pq, (new_dist, neighbor))
    
    return distances

# Topological Sort
def topological_sort(graph, num_nodes):
    in_degree = [0] * num_nodes
    for node in graph:
        for neighbor in graph[node]:
            in_degree[neighbor] += 1
    
    queue = deque([i for i in range(num_nodes) if in_degree[i] == 0])
    result = []
    
    while queue:
        node = queue.popleft()
        result.append(node)
        
        for neighbor in graph.get(node, []):
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)
    
    return result if len(result) == num_nodes else []`,
    examples: [207, 210, 743, 787, 1192, 1334],
    tips: [
      "Build adjacency list first",
      "Track visited nodes",
      "Consider directed vs undirected",
    ],
  },
};

// ============================================
// SYSTEM DESIGN PATTERNS
// ============================================

export interface SystemDesignPattern {
  name: string;
  description: string;
  components: string[];
  tradeoffs: string[];
  examples: string[];
}

export const SYSTEM_DESIGN_PATTERNS: Record<string, SystemDesignPattern> = {
  loadBalancing: {
    name: "Load Balancing",
    description: "Distribute traffic across multiple servers",
    components: [
      "Load Balancer (nginx, HAProxy, AWS ELB)",
      "Health checks",
      "Session persistence",
      "SSL termination",
    ],
    tradeoffs: [
      "Round-robin: Simple but ignores server load",
      "Least connections: Better distribution but more state",
      "IP hash: Session affinity but uneven distribution",
    ],
    examples: ["Netflix", "Google", "Facebook"],
  },

  caching: {
    name: "Caching",
    description: "Store frequently accessed data in fast storage",
    components: [
      "Cache (Redis, Memcached)",
      "Cache invalidation strategy",
      "TTL configuration",
      "Cache-aside vs write-through",
    ],
    tradeoffs: [
      "Cache-aside: More control but cache miss penalty",
      "Write-through: Consistency but write latency",
      "Write-behind: Fast writes but data loss risk",
    ],
    examples: ["CDN for static content", "Session storage", "Database query cache"],
  },

  database: {
    name: "Database Design",
    description: "Data storage and retrieval strategies",
    components: [
      "SQL vs NoSQL decision",
      "Indexing strategy",
      "Sharding/Partitioning",
      "Replication",
    ],
    tradeoffs: [
      "SQL: ACID but harder to scale",
      "NoSQL: Scalable but eventual consistency",
      "Sharding: Scale but complex joins",
      "Replication: Availability but consistency lag",
    ],
    examples: ["MySQL + read replicas", "MongoDB sharding", "Cassandra ring"],
  },

  messageQueue: {
    name: "Message Queue",
    description: "Asynchronous communication between services",
    components: [
      "Message broker (Kafka, RabbitMQ, SQS)",
      "Producers and consumers",
      "Dead letter queue",
      "Message ordering",
    ],
    tradeoffs: [
      "At-most-once: Fast but message loss",
      "At-least-once: Reliable but duplicates",
      "Exactly-once: Ideal but complex",
    ],
    examples: ["Order processing", "Email notifications", "Log aggregation"],
  },

  microservices: {
    name: "Microservices",
    description: "Decompose application into independent services",
    components: [
      "Service discovery",
      "API Gateway",
      "Service mesh",
      "Circuit breaker",
    ],
    tradeoffs: [
      "Independent deployment but operational complexity",
      "Technology flexibility but data consistency",
      "Scalability but network latency",
    ],
    examples: ["Netflix", "Uber", "Amazon"],
  },

  cdn: {
    name: "Content Delivery Network",
    description: "Distribute content geographically",
    components: [
      "Edge servers",
      "Origin server",
      "Cache invalidation",
      "SSL/TLS",
    ],
    tradeoffs: [
      "Lower latency but cache coherence",
      "Reduced origin load but cost",
      "Better availability but content freshness",
    ],
    examples: ["CloudFlare", "Akamai", "AWS CloudFront"],
  },

  rateLimit: {
    name: "Rate Limiting",
    description: "Control request rate to protect services",
    components: [
      "Token bucket",
      "Leaky bucket",
      "Fixed window",
      "Sliding window",
    ],
    tradeoffs: [
      "Token bucket: Allows bursts",
      "Leaky bucket: Smooth traffic",
      "Fixed window: Simple but edge spikes",
      "Sliding window: Accurate but more memory",
    ],
    examples: ["API rate limits", "DDoS protection", "Fair usage"],
  },
};

// ============================================
// COMPANY-SPECIFIC KNOWLEDGE
// ============================================

export interface CompanyProfile {
  name: string;
  interviewStyle: string;
  focusAreas: string[];
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
  };
  behavioralFocus: string[];
  typicalRounds: string[];
  tips: string[];
  frequentProblems: number[]; // LeetCode numbers
}

export const COMPANY_PROFILES: Record<string, CompanyProfile> = {
  google: {
    name: "Google",
    interviewStyle: "Algorithm-heavy, deep technical discussions",
    focusAreas: ["Trees", "Graphs", "Dynamic Programming", "System Design", "Math"],
    difficultyDistribution: { easy: 0.2, medium: 0.5, hard: 0.3 },
    behavioralFocus: ["Googleyness", "Leadership", "Innovation"],
    typicalRounds: [
      "Phone Screen (1 coding)",
      "Onsite: 4-5 rounds",
      "2 Coding, 1 System Design, 1 Behavioral, 1 Team Match",
    ],
    tips: [
      "Think out loud",
      "Consider edge cases thoroughly",
      "Optimize step by step",
      "Ask clarifying questions",
    ],
    frequentProblems: [42, 76, 124, 200, 235, 301, 329, 332],
  },

  meta: {
    name: "Meta (Facebook)",
    interviewStyle: "Practical coding, fast iteration",
    focusAreas: ["Arrays", "Strings", "BFS/DFS", "Trees", "Optimization"],
    difficultyDistribution: { easy: 0.25, medium: 0.55, hard: 0.2 },
    behavioralFocus: ["Move Fast", "Be Bold", "Focus on Impact"],
    typicalRounds: [
      "Phone Screen (2 coding problems)",
      "Onsite: 4 rounds",
      "2 Coding, 1 System Design, 1 Behavioral",
    ],
    tips: [
      "Write working code fast, then optimize",
      "Communicate trade-offs",
      "Show product thinking",
      "Two problems in 45 minutes",
    ],
    frequentProblems: [1, 56, 88, 125, 200, 238, 273, 560],
  },

  amazon: {
    name: "Amazon",
    interviewStyle: "Leadership Principles focused",
    focusAreas: ["Arrays", "Trees", "Design", "OOP", "Behavioral"],
    difficultyDistribution: { easy: 0.3, medium: 0.5, hard: 0.2 },
    behavioralFocus: [
      "Customer Obsession",
      "Ownership",
      "Bias for Action",
      "Deliver Results",
      "Dive Deep",
    ],
    typicalRounds: [
      "Phone Screen (1-2 coding)",
      "Onsite: 5 rounds (Loop)",
      "Each round: 30min behavioral + 30min coding",
    ],
    tips: [
      "STAR method for behavioral",
      "Connect answers to Leadership Principles",
      "Show customer focus",
      "Demonstrate ownership",
    ],
    frequentProblems: [1, 21, 42, 127, 200, 253, 297, 763],
  },

  microsoft: {
    name: "Microsoft",
    interviewStyle: "Collaborative, design-focused",
    focusAreas: ["Design Patterns", "OOP", "System Design", "Data Structures"],
    difficultyDistribution: { easy: 0.35, medium: 0.45, hard: 0.2 },
    behavioralFocus: ["Growth Mindset", "Teamwork", "Customer Focus"],
    typicalRounds: [
      "Phone Screen",
      "Onsite: 4-5 rounds",
      "1-2 Coding, 1 System Design, 1 Hiring Manager, 1 As-appropriate",
    ],
    tips: [
      "Focus on clean, maintainable code",
      "Discuss design trade-offs",
      "Show collaboration skills",
      "Ask about the team and projects",
    ],
    frequentProblems: [1, 2, 23, 54, 73, 146, 200, 297],
  },

  apple: {
    name: "Apple",
    interviewStyle: "Deep technical, attention to detail",
    focusAreas: ["Low-level programming", "System design", "Performance", "Security"],
    difficultyDistribution: { easy: 0.2, medium: 0.5, hard: 0.3 },
    behavioralFocus: ["Excellence", "Innovation", "Collaboration"],
    typicalRounds: [
      "Phone Screen",
      "Technical Phone Screen",
      "Onsite: 4-6 rounds",
    ],
    tips: [
      "Know your fundamentals deeply",
      "Attention to performance details",
      "Discuss memory management",
      "Show passion for Apple products",
    ],
    frequentProblems: [1, 23, 42, 76, 146, 200, 239, 295],
  },
};

// ============================================
// COMPLEXITY ANALYSIS HELPERS
// ============================================

export interface ComplexityInfo {
  time: string;
  space: string;
  explanation: string;
}

export function analyzeComplexity(pattern: string): ComplexityInfo {
  const complexities: Record<string, ComplexityInfo> = {
    "nested loops": {
      time: "O(n²)",
      space: "O(1)",
      explanation: "Two nested loops over input",
    },
    "single loop": {
      time: "O(n)",
      space: "O(1)",
      explanation: "Linear traversal",
    },
    "binary search": {
      time: "O(log n)",
      space: "O(1)",
      explanation: "Halving search space each step",
    },
    recursion: {
      time: "O(2^n)",
      space: "O(n)",
      explanation: "Exponential due to branching",
    },
    "memoization": {
      time: "O(n)",
      space: "O(n)",
      explanation: "Each subproblem solved once",
    },
    "heap operations": {
      time: "O(n log k)",
      space: "O(k)",
      explanation: "n insertions into heap of size k",
    },
    sorting: {
      time: "O(n log n)",
      space: "O(n) or O(log n)",
      explanation: "Comparison-based sorting",
    },
    "hash map": {
      time: "O(n)",
      space: "O(n)",
      explanation: "O(1) lookup, O(n) storage",
    },
  };

  return (
    complexities[pattern.toLowerCase()] || {
      time: "Unknown",
      space: "Unknown",
      explanation: "Pattern not recognized",
    }
  );
}

// ============================================
// HELPER FUNCTIONS
// ============================================

export function getPatternForProblem(description: string): LeetCodePattern | null {
  const lowerDesc = description.toLowerCase();

  // Pattern detection heuristics
  const patternHints: [RegExp, string][] = [
    [/two\s*sum|pair|sorted.*find/i, "twoPointers"],
    [/substring|subarray.*sum|window/i, "slidingWindow"],
    [/sorted.*search|rotated|binary/i, "binarySearch"],
    [/tree|node|left|right|root/i, "dfs"],
    [/level|shortest|minimum\s*steps/i, "bfs"],
    [/maximum|minimum|count\s*ways|fibonacci/i, "dynamicProgramming"],
    [/all\s*combinations|permutations|subsets/i, "backtracking"],
    [/frequency|count|duplicate|anagram/i, "hashMap"],
    [/k\s*largest|k\s*smallest|median/i, "heap"],
    [/prefix|autocomplete|dictionary/i, "trie"],
    [/connected|component|union|cycle/i, "unionFind"],
    [/next\s*greater|histogram|temperature/i, "monoticStack"],
    [/shortest\s*path|dijkstra|graph/i, "graph"],
  ];

  for (const [regex, patternKey] of patternHints) {
    if (regex.test(lowerDesc)) {
      return LEETCODE_PATTERNS[patternKey];
    }
  }

  return null;
}

export function generateHint(problemDescription: string): string {
  const pattern = getPatternForProblem(problemDescription);

  if (pattern) {
    return `This looks like a ${pattern.name} problem. ${pattern.whenToUse[0]}. Time: ${pattern.timeComplexity}, Space: ${pattern.spaceComplexity}`;
  }

  return "Analyze the problem constraints and think about what data structure would help.";
}

export function getSolutionTemplate(patternName: string): string {
  const pattern = LEETCODE_PATTERNS[patternName];
  return pattern?.template || "// No template available for this pattern";
}

// Export everything
export const CodingKnowledge = {
  patterns: LEETCODE_PATTERNS,
  systemDesign: SYSTEM_DESIGN_PATTERNS,
  companies: COMPANY_PROFILES,
  getPatternForProblem,
  generateHint,
  getSolutionTemplate,
  analyzeComplexity,
};
