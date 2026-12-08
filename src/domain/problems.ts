import type { Problem } from './types';

export const PROBLEMS: Record<string, Problem> = {
  'binary-search': {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    dataStructure: 'array',
    functionName: 'search_target',
    inputKind: 'standard',
    description:
      'Given a strictly ascending sorted list of integers `nums` and an integer `target`, return the index of `target`, or `-1` if it is not present.',
    examples: [
      { input: 'nums = [-1, 0, 3, 5, 9, 12], target = 9', output: '4' },
      { input: 'nums = [-1, 0, 3, 5, 9, 12], target = 2', output: '-1' },
    ],
    constraints: ['1 <= len(nums) <= 10^5', 'nums is sorted in strictly ascending order'],
    optimalComplexity: 'O(log n)',
    expectedTiers: [
      { complexity: 'O(log n)', approach: 'Binary search halving the interval each step' },
      { complexity: 'O(n)', approach: 'Linear scan across the list' },
    ],
    starterPython: `def search_target(nums: list[int], target: int) -> int:\n    # Return the index of target, or -1 if absent\n    pass\n`,
    testCases: [
      { name: 'Found in middle', args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { name: 'Missing element', args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { name: 'Single hit', args: [[5], 5], expected: 0 },
      { name: 'Left boundary', args: [[1, 3, 5, 7, 9], 1], expected: 0 },
    ],
    benchmark: {
      generator: 'binary-search',
      sizes: [64, 256, 1024, 4096],
    },
    hints: [
      {
        level: 1,
        title: 'Discard Half Each Step',
        hpCost: 10,
        text: 'Check the middle index first. Because nums is sorted, comparing nums[mid] against target eliminates half of the remaining range.',
      },
      {
        level: 2,
        title: 'Maintain Two Bounds',
        hpCost: 20,
        text: 'Track lo = 0 and hi = len(nums) - 1. While lo <= hi, inspect mid = (lo + hi) // 2 and shrink lo or hi.',
      },
      {
        level: 3,
        title: 'Step-by-Step Pseudocode',
        hpCost: 35,
        text: 'lo, hi = 0, len(nums) - 1; while lo <= hi: mid = (lo + hi) // 2; if nums[mid] == target: return mid; elif nums[mid] < target: lo = mid + 1; else: hi = mid - 1; return -1',
      },
    ],
  },

  'two-sum': {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    dataStructure: 'hashmap',
    functionName: 'two_sum',
    inputKind: 'standard',
    description:
      'Given an integer list `nums` and an integer `target`, return the two distinct indices `[i, j]` whose values sum to `target`. Exactly one solution exists.',
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' },
    ],
    constraints: ['2 <= len(nums) <= 10^4', 'Exactly one valid pair exists'],
    optimalComplexity: 'O(n)',
    expectedTiers: [
      { complexity: 'O(n)', approach: 'Single-pass dict storing seen value -> index' },
      { complexity: 'O(n log n)', approach: 'Sort value-index pairs then converge two pointers' },
      { complexity: 'O(n^2)', approach: 'Nested loops testing every pair' },
    ],
    starterPython: `def two_sum(nums: list[int], target: int) -> list[int]:\n    # Return [i, j] such that nums[i] + nums[j] == target\n    pass\n`,
    testCases: [
      { name: 'Basic pair', args: [[2, 7, 11, 15], 9], expected: [0, 1], compareMode: 'unordered-array' },
      { name: 'Middle pair', args: [[3, 2, 4], 6], expected: [1, 2], compareMode: 'unordered-array' },
      { name: 'Duplicate values', args: [[3, 3], 6], expected: [0, 1], compareMode: 'unordered-array' },
      { name: 'Negative numbers', args: [[-3, 4, 3, 90], 0], expected: [0, 2], compareMode: 'unordered-array' },
    ],
    benchmark: {
      generator: 'two-sum',
      sizes: [64, 256, 1024, 4096],
    },
    hints: [
      {
        level: 1,
        title: 'Look Up the Complement',
        hpCost: 10,
        text: 'At value x, the only partner that works is target - x. Store prior numbers so checking for target - x takes O(1).',
      },
      {
        level: 2,
        title: 'Dictionary Mapping',
        hpCost: 20,
        text: 'Keep seen = {} mapping number -> index while iterating enumerate(nums). Check (target - x) in seen before inserting x.',
      },
      {
        level: 3,
        title: 'Step-by-Step Pseudocode',
        hpCost: 35,
        text: 'seen = {}; for i, x in enumerate(nums): need = target - x; if need in seen: return [seen[need], i]; seen[x] = i',
      },
    ],
  },

  'daily-temperatures': {
    id: 'daily-temperatures',
    title: 'Daily Temperatures',
    difficulty: 'Medium',
    dataStructure: 'stack',
    functionName: 'daily_temperatures',
    inputKind: 'standard',
    description:
      'Given a list of daily `temperatures`, return a list `answer` where `answer[i]` is how many days after day `i` you must wait for a strictly warmer temperature (or `0` if none exists).',
    examples: [
      { input: 'temperatures = [73, 74, 75, 71, 69, 72, 76, 73]', output: '[1, 1, 4, 2, 1, 1, 0, 0]' },
      { input: 'temperatures = [30, 40, 50, 60]', output: '[1, 1, 1, 0]' },
    ],
    constraints: ['1 <= len(temperatures) <= 10^4'],
    optimalComplexity: 'O(n)',
    expectedTiers: [
      { complexity: 'O(n)', approach: 'Monotonic decreasing stack of waiting indices' },
      { complexity: 'O(n^2)', approach: 'Scan forward from each day i until a warmer day appears' },
    ],
    starterPython: `def daily_temperatures(temperatures: list[int]) -> list[int]:\n    # Return days to wait for a warmer temperature for each index\n    pass\n`,
    testCases: [
      { name: 'Classic forecast', args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
      { name: 'Strictly rising', args: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
      { name: 'Strictly falling', args: [[80, 70, 60, 50]], expected: [0, 0, 0, 0] },
      { name: 'Plateau then spike', args: [[50, 50, 50, 60]], expected: [3, 2, 1, 0] },
    ],
    benchmark: {
      generator: 'daily-temperatures',
      sizes: [64, 256, 1024, 4096],
    },
    hints: [
      {
        level: 1,
        title: 'Keep Unresolved Days',
        hpCost: 10,
        text: 'Store indices of cooler days waiting for a warmer day. One warm spike can resolve many waiting days at once.',
      },
      {
        level: 2,
        title: 'Monotonic Decreasing Stack',
        hpCost: 20,
        text: 'While stack is non-empty and temperatures[i] > temperatures[stack[-1]], pop prev and set ans[prev] = i - prev.',
      },
      {
        level: 3,
        title: 'Step-by-Step Pseudocode',
        hpCost: 35,
        text: 'ans = [0]*len(t); st = []; for i, x in enumerate(t): while st and x > t[st[-1]]: p = st.pop(); ans[p] = i - p; st.append(i); return ans',
      },
    ],
  },

  'balanced-tree': {
    id: 'balanced-tree',
    title: 'Balanced Binary Tree',
    difficulty: 'Medium',
    dataStructure: 'tree',
    functionName: 'is_balanced',
    inputKind: 'tree',
    description:
      'Given the `root` of a binary tree (`TreeNode` with `.val`, `.left`, `.right`), return `True` if every node has left and right subtree heights differing by at most `1`, and `False` otherwise.',
    examples: [
      { input: 'root = [3, 9, 20, null, null, 15, 7]', output: 'True' },
      { input: 'root = [1, 2, 2, 3, 3, null, null, 4, 4]', output: 'False' },
    ],
    constraints: ['TreeNode has .val, .left, .right', '0 <= nodes <= 5000'],
    optimalComplexity: 'O(n)',
    expectedTiers: [
      { complexity: 'O(n)', approach: 'Single bottom-up DFS returning height or -1 sentinel on imbalance' },
      { complexity: 'O(n log n)', approach: 'Top-down recursion recomputing height(node) at every node' },
    ],
    starterPython: `# TreeNode has .val, .left, .right\ndef is_balanced(root) -> bool:\n    # Return True if the tree is height-balanced\n    pass\n`,
    testCases: [
      { name: 'Balanced tree', args: [[3, 9, 20, null, null, 15, 7]], expected: true },
      { name: 'Unbalanced deep left', args: [[1, 2, 2, 3, 3, null, null, 4, 4]], expected: false },
      { name: 'Empty tree', args: [[]], expected: true },
      { name: 'Skewed chain', args: [[1, 2, null, 3, null, 4]], expected: false },
    ],
    benchmark: {
      generator: 'balanced-tree',
      sizes: [64, 256, 1024, 4096],
    },
    hints: [
      {
        level: 1,
        title: 'Do Not Recompute Heights',
        hpCost: 10,
        text: 'Calling a separate height() helper inside is_balanced() visits subtrees repeatedly. Compute height and balance in one pass.',
      },
      {
        level: 2,
        title: 'Bottom-Up Sentinel',
        hpCost: 20,
        text: 'Write dfs(node) returning subtree height if balanced, or -1 immediately when any child returns -1 or abs(left - right) > 1.',
      },
      {
        level: 3,
        title: 'Step-by-Step Pseudocode',
        hpCost: 35,
        text: 'def dfs(n): if not n: return 0; l = dfs(n.left); if l == -1: return -1; r = dfs(n.right); if r == -1 or abs(l - r) > 1: return -1; return 1 + max(l, r); return dfs(root) != -1',
      },
    ],
  },

  'house-robber': {
    id: 'house-robber',
    title: 'House Robber',
    difficulty: 'Medium',
    dataStructure: 'dp',
    functionName: 'rob',
    inputKind: 'standard',
    description:
      'Given a list of non-negative integers `nums` representing gold in each house along a street, return the maximum total gold you can rob without robbing two adjacent houses.',
    examples: [
      { input: 'nums = [1, 2, 3, 1]', output: '4', explanation: 'Rob house 0 (1) and house 2 (3) for 4.' },
      { input: 'nums = [2, 7, 9, 3, 1]', output: '12', explanation: 'Rob 2 + 9 + 1 = 12.' },
    ],
    constraints: ['1 <= len(nums) <= 10^4'],
    optimalComplexity: 'O(n)',
    expectedTiers: [
      { complexity: 'O(n)', approach: 'Bottom-up rolling DP or top-down memoization' },
      { complexity: 'O(2^n)', approach: 'Unmemoized pick-or-skip recursion' },
    ],
    starterPython: `def rob(nums: list[int]) -> int:\n    # Return max gold without robbing two adjacent houses\n    pass\n`,
    testCases: [
      { name: 'Four houses', args: [[1, 2, 3, 1]], expected: 4 },
      { name: 'Five houses', args: [[2, 7, 9, 3, 1]], expected: 12 },
      { name: 'Skip two middle', args: [[2, 1, 1, 2]], expected: 4 },
      { name: 'Single house', args: [[9]], expected: 9 },
    ],
    benchmark: {
      generator: 'house-robber',
      sizes: [12, 16, 20, 24],
      linearFallbackSizes: [64, 256, 1024, 4096],
    },
    hints: [
      {
        level: 1,
        title: 'Two Choices at Each House',
        hpCost: 10,
        text: 'At house i, either skip it (keep best through i-1) or rob it (nums[i] + best through i-2).',
      },
      {
        level: 2,
        title: 'Two Rolling Variables',
        hpCost: 20,
        text: 'Track prev2 and prev1 in a single pass. Each step computes cur = max(prev1, prev2 + x), then shifts prev2, prev1 = prev1, cur.',
      },
      {
        level: 3,
        title: 'Step-by-Step Pseudocode',
        hpCost: 35,
        text: 'prev2, prev1 = 0, 0; for x in nums: prev2, prev1 = prev1, max(prev1, prev2 + x); return prev1',
      },
    ],
  },
};
