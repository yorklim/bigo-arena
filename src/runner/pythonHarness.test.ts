import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { classifyComplexity } from '../domain/complexity.ts';
import { PROBLEMS } from '../domain/problems.ts';
import type { ComplexityClass, OpSample, Problem } from '../domain/types.ts';
import { PYTHON_HARNESS } from './pythonHarness.ts';

function runHarnessInPython(code: string, problem: Problem) {
  const driver = `
import json, sys
${PYTHON_HARNESS}
payload = json.loads(sys.stdin.read())
print(_run_battle(payload['code'], json.dumps(payload['problem'])))
`;
  const stdout = execFileSync('python', ['-c', driver], {
    input: JSON.stringify({ code, problem }),
    encoding: 'utf-8',
    timeout: 10000,
  });
  return JSON.parse(stdout.trim()) as {
    allPassed: boolean;
    compileError?: string;
    opSamples: OpSample[];
  };
}

const CASES: {
  label: string;
  problemId: string;
  expectedComplexity: ComplexityClass;
  code: string;
}[] = [
  {
    label: 'Binary Search O(log n)',
    problemId: 'binary-search',
    expectedComplexity: 'O(log n)',
    code: `def search_target(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
  },
  {
    label: 'Binary Search O(n) linear',
    problemId: 'binary-search',
    expectedComplexity: 'O(n)',
    code: `def search_target(nums, target):
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1`,
  },
  {
    label: 'Two Sum O(n) dict',
    problemId: 'two-sum',
    expectedComplexity: 'O(n)',
    code: `def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i
    return []`,
  },
  {
    label: 'Two Sum O(n log n) sorted + two pointers',
    problemId: 'two-sum',
    expectedComplexity: 'O(n log n)',
    code: `def two_sum(nums, target):
    pairs = sorted((v, i) for i, v in enumerate(nums))
    l, r = 0, len(pairs) - 1
    while l < r:
        s = pairs[l][0] + pairs[r][0]
        if s == target:
            return [pairs[l][1], pairs[r][1]]
        if s < target:
            l += 1
        else:
            r -= 1
    return []`,
  },
  {
    label: 'Two Sum O(n^2) nested loops',
    problemId: 'two-sum',
    expectedComplexity: 'O(n^2)',
    code: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
  },
  {
    label: 'Daily Temperatures O(n) monotonic stack',
    problemId: 'daily-temperatures',
    expectedComplexity: 'O(n)',
    code: `def daily_temperatures(temperatures):
    ans = [0] * len(temperatures)
    st = []
    for i, t in enumerate(temperatures):
        while st and t > temperatures[st[-1]]:
            prev = st.pop()
            ans[prev] = i - prev
        st.append(i)
    return ans`,
  },
  {
    label: 'Daily Temperatures O(n^2) brute force',
    problemId: 'daily-temperatures',
    expectedComplexity: 'O(n^2)',
    code: `def daily_temperatures(temperatures):
    ans = [0] * len(temperatures)
    for i in range(len(temperatures)):
        for j in range(i + 1, len(temperatures)):
            if temperatures[j] > temperatures[i]:
                ans[i] = j - i
                break
    return ans`,
  },
  {
    label: 'Balanced Binary Tree O(n) bottom-up DFS',
    problemId: 'balanced-tree',
    expectedComplexity: 'O(n)',
    code: `def is_balanced(root):
    def dfs(node):
        if not node:
            return 0
        l = dfs(node.left)
        if l == -1:
            return -1
        r = dfs(node.right)
        if r == -1 or abs(l - r) > 1:
            return -1
        return 1 + max(l, r)
    return dfs(root) != -1`,
  },
  {
    label: 'Balanced Binary Tree O(n log n) top-down height',
    problemId: 'balanced-tree',
    expectedComplexity: 'O(n log n)',
    code: `def is_balanced(root):
    def height(node):
        if not node:
            return 0
        return 1 + max(height(node.left), height(node.right))
    if not root:
        return True
    if abs(height(root.left) - height(root.right)) > 1:
        return False
    return is_balanced(root.left) and is_balanced(root.right)`,
  },
  {
    label: 'House Robber O(n) DP',
    problemId: 'house-robber',
    expectedComplexity: 'O(n)',
    code: `def rob(nums):
    prev2, prev1 = 0, 0
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1`,
  },
  {
    label: 'House Robber O(2^n) naive recursion',
    problemId: 'house-robber',
    expectedComplexity: 'O(2^n)',
    code: `def rob(nums):
    def go(i):
        if i >= len(nums):
            return 0
        return max(go(i + 1), nums[i] + go(i + 2))
    return go(0)`,
  },
];

describe('Python op-counter harness against real optimal and suboptimal solutions', () => {
  for (const tc of CASES) {
    it(`passes correctness and classifies ${tc.label}`, () => {
      const res = runHarnessInPython(tc.code, PROBLEMS[tc.problemId]);
      assert.equal(res.compileError, undefined);
      assert.equal(res.allPassed, true);
      const cls = classifyComplexity(res.opSamples);
      assert.equal(
        cls.complexity,
        tc.expectedComplexity,
        `samples=${JSON.stringify(res.opSamples)}`
      );
    });
  }
});
