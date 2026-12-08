export const PYTHON_HARNESS = `
import ast
import contextlib
import gc
import io
import json
import math
import random
import sys
import tracemalloc


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def _build_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    q = [root]
    i = 1
    while q and i < len(arr):
        node = q.pop(0)
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root


def _build_complete_tree(n):
    if n <= 0:
        return None
    nodes = [TreeNode(i + 1) for i in range(n)]
    for i in range(n):
        l, r = 2 * i + 1, 2 * i + 2
        if l < n:
            nodes[i].left = nodes[l]
        if r < n:
            nodes[i].right = nodes[r]
    return nodes[0]


def _gen_args(generator, n):
    rng = random.Random(42 + n * 17)
    if generator == 'binary-search':
        return [[i * 2 for i in range(n)], n * 2 - 1]
    if generator == 'two-sum':
        nums = [i * 2 + 1 for i in range(n)]
        head = nums[:-2]
        rng.shuffle(head)
        nums = head + [1000001, 2000003]
        return [nums, 3000004]
    if generator == 'daily-temperatures':
        temps = [n - i + 30 for i in range(n - 1)] + [n + 50]
        return [temps]
    if generator == 'balanced-tree':
        return [_build_complete_tree(n)]
    if generator == 'house-robber':
        return [[rng.randint(1, 50) for _ in range(n)]]
    return []


def _compare(actual, expected, mode):
    if mode == 'unordered-array' and isinstance(actual, list) and isinstance(expected, list):
        return sorted(actual) == sorted(expected)
    return actual == expected


class _OpCapError(Exception):
    pass


class _CostRewriter(ast.NodeTransformer):
    def visit_Call(self, node):
        self.generic_visit(node)
        if isinstance(node.func, ast.Attribute) and node.func.attr == 'sort':
            return ast.Call(
                func=ast.Name(id='__arena_method_sort', ctx=ast.Load()),
                args=[node.func.value, *node.args],
                keywords=node.keywords,
            )
        return node

    def visit_Compare(self, node):
        self.generic_visit(node)
        if len(node.ops) == 1 and isinstance(node.ops[0], (ast.In, ast.NotIn)):
            helper = '__arena_in' if isinstance(node.ops[0], ast.In) else '__arena_not_in'
            return ast.Call(
                func=ast.Name(id=helper, ctx=ast.Load()),
                args=[node.left, node.comparators[0]],
                keywords=[],
            )
        return node


def _compile_user_code(user_code):
    tree = ast.parse(user_code, filename='<user>', mode='exec')
    tree = _CostRewriter().visit(tree)
    ast.fix_missing_locations(tree)
    return compile(tree, '<user>', 'exec')


def _measure_ops(fn, args, counter, max_ops=250000):
    counter['ops'] = 0
    counter['max'] = max_ops

    def tracer(frame, event, arg):
        if frame.f_code.co_filename == '<user>' and event in ('line', 'call'):
            counter['ops'] += 1
            if counter['ops'] > counter['max']:
                raise _OpCapError()
        return tracer

    sys.settrace(tracer)
    try:
        fn(*args)
        return {'ops': counter['ops'], 'capped': False}
    except _OpCapError:
        return {'ops': counter['ops'], 'capped': True}
    finally:
        sys.settrace(None)


def _measure_space(fn, args, max_calls=250000):
    peak_bytes = 0
    gc.collect()
    if tracemalloc.is_tracing():
        tracemalloc.stop()
    tracemalloc.start()
    tracemalloc.reset_peak()
    try:
        fn(*args)
        _, peak_bytes = tracemalloc.get_traced_memory()
    finally:
        tracemalloc.stop()

    depth = [0]
    max_depth = [1]
    calls = [0]

    def depth_tracer(frame, event, arg):
        if frame.f_code.co_filename == '<user>':
            if event == 'call':
                calls[0] += 1
                if calls[0] > max_calls:
                    raise _OpCapError()
                depth[0] += 1
                if depth[0] > max_depth[0]:
                    max_depth[0] = depth[0]
            elif event == 'return':
                depth[0] -= 1
        return depth_tracer

    sys.settrace(depth_tracer)
    try:
        fn(*args)
    except _OpCapError:
        pass
    finally:
        sys.settrace(None)

    return {'bytes': int(peak_bytes), 'maxDepth': int(max_depth[0])}


def _run_battle(user_code, problem_json):
    problem = json.loads(problem_json)
    buf = io.StringIO()
    counter = {'ops': 0, 'max': 250000}

    def _add_ops(cost):
        counter['ops'] += cost
        if counter['ops'] > counter['max']:
            raise _OpCapError()

    def _counted_sorted(iterable, *args, **kwargs):
        items = list(iterable)
        n = len(items)
        if n > 1:
            _add_ops(int(math.ceil(n * math.log2(n))))
        return sorted(items, *args, **kwargs)

    def _arena_method_sort(obj, *args, **kwargs):
        if isinstance(obj, list):
            n = len(obj)
            if n > 1:
                _add_ops(int(math.ceil(n * math.log2(n))))
        return obj.sort(*args, **kwargs)

    def _arena_in(item, container):
        if isinstance(container, (list, tuple, str)):
            _add_ops(max(1, len(container)))
        else:
            _add_ops(1)
        return item in container

    def _arena_not_in(item, container):
        return not _arena_in(item, container)

    ns = {
        'TreeNode': TreeNode,
        'sorted': _counted_sorted,
        '__arena_method_sort': _arena_method_sort,
        '__arena_in': _arena_in,
        '__arena_not_in': _arena_not_in,
    }

    try:
        compiled = _compile_user_code(user_code)
        with contextlib.redirect_stdout(buf):
            exec(compiled, ns)
    except Exception as e:
        return json.dumps({
            'allPassed': False,
            'testResults': [],
            'compileError': f'{type(e).__name__}: {e}',
            'opSamples': [],
            'stdout': buf.getvalue().splitlines()[:30],
        })

    fn = ns.get(problem['functionName'])
    if not callable(fn):
        return json.dumps({
            'allPassed': False,
            'testResults': [],
            'compileError': f'Expected a function named "{problem["functionName"]}".',
            'opSamples': [],
            'stdout': buf.getvalue().splitlines()[:30],
        })

    results = []
    for tc in problem['testCases']:
        try:
            counter['ops'] = 0
            counter['max'] = 500000
            args = (
                [_build_tree(tc['args'][0])]
                if problem.get('inputKind') == 'tree'
                else json.loads(json.dumps(tc['args']))
            )
            with contextlib.redirect_stdout(buf):
                actual = fn(*args)
            passed = _compare(actual, tc['expected'], tc.get('compareMode', 'deep'))
            results.append({
                'name': tc['name'],
                'passed': passed,
                'expected': tc['expected'],
                'actual': actual,
            })
        except Exception as e:
            results.append({
                'name': tc['name'],
                'passed': False,
                'expected': tc['expected'],
                'actual': None,
                'error': f'{type(e).__name__}: {e}',
            })

    if not all(r['passed'] for r in results):
        return json.dumps({
            'allPassed': False,
            'testResults': results,
            'opSamples': [],
            'stdout': buf.getvalue().splitlines()[:30],
        })

    bench = problem['benchmark']
    gen = bench['generator']
    sizes = bench['sizes']

    def sample_sizes(size_list):
        out = []
        for n in size_list:
            args = _gen_args(gen, n)
            m = _measure_ops(fn, args, counter, max_ops=250000)
            out.append({'n': n, 'ops': m['ops'], 'capped': m['capped']})
            if m['capped']:
                break
        return out

    samples = sample_sizes(sizes)

    fallback = bench.get('linearFallbackSizes')
    used_fallback = False
    if (
        fallback
        and len(samples) == len(sizes)
        and all(not s['capped'] for s in samples)
        and samples[-1]['ops'] < 400
    ):
        samples = sample_sizes(fallback)
        used_fallback = True

    old_limit = sys.getrecursionlimit()
    try:
        if old_limit < 2500:
            sys.setrecursionlimit(2500)
    except Exception:
        pass

    if fallback and not used_fallback:
        space_sizes = [10, 14, 18]
    else:
        space_sizes = [64, 192, 512]

    space_samples = []
    try:
        # Warm up once on small input so one-time caches don't skew the first space sample
        fn(*_gen_args(gen, 12))
        for n in space_sizes:
            s_args = _gen_args(gen, n)
            sp = _measure_space(fn, s_args)
            space_samples.append({'n': n, 'bytes': sp['bytes'], 'maxDepth': sp['maxDepth']})
    except Exception:
        space_samples = []
    finally:
        try:
            sys.setrecursionlimit(old_limit)
        except Exception:
            pass

    return json.dumps({
        'allPassed': True,
        'testResults': results,
        'opSamples': samples,
        'spaceSamples': space_samples,
        'stdout': buf.getvalue().splitlines()[:30],
    })
`;
