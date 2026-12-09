import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { classifyComplexity, classifySpaceComplexity } from '../domain/complexity.ts';
import { MONSTERS } from '../domain/monsters.ts';
import { PROBLEMS } from '../domain/problems.ts';
import type { ComplexityClass, OpSample, Problem, SpaceSample } from '../domain/types.ts';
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
    testResults: { name: string; passed: boolean }[];
    compileError?: string;
    opSamples: OpSample[];
    spaceSamples: SpaceSample[];
  };
}

const CASES: {
  label: string;
  problemId: string;
  expectedComplexity: ComplexityClass;
  expectedSpace: ComplexityClass;
  code: string;
}[] = [
  {
    label: 'Binary Search O(log n) time, O(1) space',
    problemId: 'binary-search',
    expectedComplexity: 'O(log n)',
    expectedSpace: 'O(1)',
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
    label: 'Binary Search recursive O(log n) time, O(log n) space',
    problemId: 'binary-search',
    expectedComplexity: 'O(log n)',
    expectedSpace: 'O(log n)',
    code: `def search_target(nums, target):
    def go(lo, hi):
        if lo > hi:
            return -1
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            return go(mid + 1, hi)
        return go(lo, mid - 1)
    return go(0, len(nums) - 1)`,
  },
  {
    label: 'Binary Search O(n) linear time, O(1) space',
    problemId: 'binary-search',
    expectedComplexity: 'O(n)',
    expectedSpace: 'O(1)',
    code: `def search_target(nums, target):
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1`,
  },
  {
    label: 'Two Sum O(n) dict time, O(n) space',
    problemId: 'two-sum',
    expectedComplexity: 'O(n)',
    expectedSpace: 'O(n)',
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
    label: 'Two Sum O(n log n) sorted + two pointers, O(n) space',
    problemId: 'two-sum',
    expectedComplexity: 'O(n log n)',
    expectedSpace: 'O(n)',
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
    label: 'Two Sum O(n^2) nested loops, O(1) space',
    problemId: 'two-sum',
    expectedComplexity: 'O(n^2)',
    expectedSpace: 'O(1)',
    code: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
  },
  {
    label: 'Daily Temperatures O(n) monotonic stack, O(n) space',
    problemId: 'daily-temperatures',
    expectedComplexity: 'O(n)',
    expectedSpace: 'O(n)',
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
    label: 'Daily Temperatures O(n^2) brute force, O(n) output space',
    problemId: 'daily-temperatures',
    expectedComplexity: 'O(n^2)',
    expectedSpace: 'O(n)',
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
    label: 'Balanced Binary Tree O(n) bottom-up DFS, O(log n) space',
    problemId: 'balanced-tree',
    expectedComplexity: 'O(n)',
    expectedSpace: 'O(log n)',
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
    label: 'Balanced Binary Tree O(n log n) top-down height, O(log n) space',
    problemId: 'balanced-tree',
    expectedComplexity: 'O(n log n)',
    expectedSpace: 'O(log n)',
    code: `def is_balanced(root):
    def height(node):
        if not node:
            return 0
        return 1 + max(height(node.left), height(node.right))
    def check(node):
        if not node:
            return True
        if abs(height(node.left) - height(node.right)) > 1:
            return False
        return check(node.left) and check(node.right)
    return check(root)`,
  },
  {
    label: 'House Robber rolling DP O(n) time, O(1) space',
    problemId: 'house-robber',
    expectedComplexity: 'O(n)',
    expectedSpace: 'O(1)',
    code: `def rob(nums):
    prev2, prev1 = 0, 0
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1`,
  },
  {
    label: 'House Robber array DP O(n) time, O(n) space',
    problemId: 'house-robber',
    expectedComplexity: 'O(n)',
    expectedSpace: 'O(n)',
    code: `def rob(nums):
    dp = [0] * (len(nums) + 2)
    for i, x in enumerate(nums):
        dp[i + 2] = max(dp[i + 1], dp[i] + x)
    return dp[-1]`,
  },
  {
    label: 'House Robber O(2^n) naive recursion, O(n) call-stack space',
    problemId: 'house-robber',
    expectedComplexity: 'O(2^n)',
    expectedSpace: 'O(n)',
    code: `def rob(nums):
    def go(i):
        if i >= len(nums):
            return 0
        return max(go(i + 1), nums[i] + go(i + 2))
    return go(0)`,
  },
];

describe('Python op-counter and space harness against real optimal and suboptimal solutions', () => {
  for (const tc of CASES) {
    it(`classifies time and space for ${tc.label}`, () => {
      const res = runHarnessInPython(tc.code, PROBLEMS[tc.problemId]);
      assert.equal(res.compileError, undefined);
      assert.equal(res.allPassed, true);
      const timeCls = classifyComplexity(res.opSamples);
      assert.equal(
        timeCls.complexity,
        tc.expectedComplexity,
        `time samples=${JSON.stringify(res.opSamples)}`
      );
      const spaceCls = classifySpaceComplexity(res.spaceSamples);
      assert.equal(
        spaceCls,
        tc.expectedSpace,
        `space samples=${JSON.stringify(res.spaceSamples)}`
      );
    });
  }
});

describe('Monster optimal reference solutions verified against real Python harness', () => {
  for (const monster of MONSTERS) {
    it(`verifies ${monster.name} (${monster.problemId}) reference solution`, () => {
      const problem = PROBLEMS[monster.problemId];
      assert.ok(problem, `missing problem ${monster.problemId}`);
      assert.ok(monster.referenceSolution.summary.trim().length > 0);
      assert.ok(
        monster.referenceSolution.code.includes(`def ${problem.functionName}(`),
        `referenceSolution.code must implement ${problem.functionName}`
      );

      const res = runHarnessInPython(monster.referenceSolution.code, problem);
      assert.equal(res.compileError, undefined);
      assert.equal(res.allPassed, true);

      const passed = res.testResults.filter((t) => t.passed).length;
      const total = res.testResults.length;
      assert.equal(total, problem.testCases.length);
      assert.equal(passed, total);

      const timeCls = classifyComplexity(res.opSamples);
      assert.equal(
        timeCls.complexity,
        problem.optimalComplexity,
        `time samples=${JSON.stringify(res.opSamples)}`
      );

      const spaceCls = classifySpaceComplexity(res.spaceSamples);
      assert.equal(
        spaceCls,
        problem.optimalSpaceComplexity,
        `space samples=${JSON.stringify(res.spaceSamples)}`
      );
    });
  }
});
