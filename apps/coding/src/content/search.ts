import { t, type Part } from "./types";

export const ds: Part = {
  id: "ds",
  title: "스택, 큐, 힙",
  week: 2,
  intro: "넣고 꺼내는 순서가 핵심인 자료구조입니다. 마지막 것(스택), 처음 것(큐), 가장 작은 것(힙).",
  drills: [
    {
      id: "stack",
      title: "스택: append와 pop",
      body: t`
        - 리스트의 끝을 꼭대기로 씁니다. 넣기 \`append\`, 꺼내기 \`pop()\`, 보기 \`stack[-1]\`
        - 꺼내거나 보기 전에 비었는지 확인: \`if stack:\` / \`if not stack:\`
        - "짝 맞추기", "직전 것과 비교해 없애기", "되돌리기"는 스택입니다.
      `,
      example: t`
        stack = []
        for x in [1, 2, 3]:
            stack.append(x)
        print(stack[-1])     # 3
        print(stack.pop(), stack)
        pair = {")": "(", "]": "["}
        ok = True
        st = []
        for c in "([)]":
            if c in "([":
                st.append(c)
            elif not st or st.pop() != pair[c]:
                ok = False
                break
        print(ok and not st)
      `,
      tasks: [
        {
          id: "stack-1",
          q: "괄호 `()`, `[]`, `{}`로 된 문자열이 올바르게 짝지어졌으면 `True`를 돌려주세요.",
          sig: "def solution(s):",
          tests: [
            ["'([]{})'", "True"],
            ["'([)]'", "False"],
            ["'(('", "False"],
            ["')'", "False"],
            ["''", "True"],
          ],
          hint: "닫는 괄호를 만났을 때 스택이 비었거나 꼭대기가 짝이 아니면 실패. 끝나고 스택이 비어 있어야 성공.",
          answer: t`
            def solution(s):
                pair = {")": "(", "]": "[", "}": "{"}
                stack = []
                for c in s:
                    if c in "([{":
                        stack.append(c)
                    elif not stack or stack.pop() != pair[c]:
                        return False
                return not stack
          `,
        },
        {
          id: "stack-2",
          q: "붙어 있는 같은 글자 두 개를 더 이상 없을 때까지 지운 결과 문자열을 돌려주세요.",
          sig: "def solution(s):",
          tests: [
            ["'baabaa'", "''"],
            ["'abccbd'", "'ad'"],
            ["'abc'", "'abc'"],
          ],
          hint: "글자마다 스택 꼭대기와 같으면 pop, 아니면 append",
          answer: t`
            def solution(s):
                stack = []
                for c in s:
                    if stack and stack[-1] == c:
                        stack.pop()
                    else:
                        stack.append(c)
                return "".join(stack)
          `,
        },
      ],
    },
    {
      id: "queue",
      title: "큐: deque",
      body: t`
        - \`from collections import deque\`, \`q = deque([1, 2, 3])\`
        - 뒤에 넣기 \`append\`, 앞에서 꺼내기 \`popleft()\`: 둘 다 O(1)
        - 리스트의 \`pop(0)\`은 O(n)이라 길면 느립니다. 큐가 필요하면 무조건 deque.
        - \`q.rotate(-k)\` 앞의 k개를 뒤로 보내기, \`q[0]\` 맨 앞 보기, \`len(q)\`
      `,
      example: t`
        from collections import deque

        q = deque([1, 2, 3, 4, 5])
        q.append(6)
        print(q.popleft(), q)
        q.rotate(-2)
        print(q)
        while q:
            print(q.popleft(), end=" ")
      `,
      tasks: [
        {
          id: "queue-1",
          q: "1부터 `n`까지 카드가 위에서부터 쌓여 있습니다. '맨 위 카드를 버리고, 그다음 맨 위 카드를 맨 아래로 옮기기'를 한 장 남을 때까지 반복합니다. 남는 카드를 돌려주세요.",
          sig: "def solution(n):",
          tests: [
            ["6", "4"],
            ["1", "1"],
            ["2", "2"],
            ["7", "6"],
          ],
          hint: "while len(q) > 1: popleft()로 버리고, popleft()한 것을 append",
          answer: t`
            from collections import deque

            def solution(n):
                q = deque(range(1, n + 1))
                while len(q) > 1:
                    q.popleft()
                    q.append(q.popleft())
                return q[0]
          `,
        },
        {
          id: "queue-2",
          q: "1번부터 `n`번까지 원으로 앉아 있습니다. 1번부터 세어 `k`번째 사람을 빼고, 그다음 사람부터 다시 세기를 반복합니다. 빠지는 순서를 돌려주세요.",
          sig: "def solution(n, k):",
          tests: [
            ["7, 3", "[3, 6, 2, 7, 5, 1, 4]"],
            ["1, 1", "[1]"],
            ["3, 1", "[1, 2, 3]"],
          ],
          hint: "k-1명을 앞에서 빼서 뒤로 보내고(rotate(-(k - 1))도 됨), 맨 앞을 popleft",
          answer: t`
            from collections import deque

            def solution(n, k):
                q = deque(range(1, n + 1))
                out = []
                while q:
                    q.rotate(-(k - 1))
                    out.append(q.popleft())
                return out
          `,
        },
      ],
    },
    {
      id: "mono-stack",
      title: "오른쪽의 첫 번째 큰 수: 단조 스택",
      body: t`
        - "각 원소마다 오른쪽에서 처음 나오는 더 큰 수"를 이중 for로 찾으면 O(n²)입니다.
        - 스택에 **아직 답을 못 찾은 인덱스**를 쌓아 둡니다. 새 값이 꼭대기 원소보다 크면, 그 값이 꼭대기의 답입니다. 꺼내고 적기를 반복합니다.
        - 각 인덱스는 한 번 들어가고 한 번 나오니 O(n)입니다. 주식 가격, 탑, 오큰수 같은 문제가 이 틀입니다.
      `,
      example: t`
        arr = [3, 5, 2, 7]
        ans = [-1] * len(arr)
        stack = []   # 인덱스
        for i, x in enumerate(arr):
            while stack and arr[stack[-1]] < x:
                ans[stack.pop()] = x
            stack.append(i)
        print(ans)   # [5, 7, 7, -1]
      `,
      tasks: [
        {
          id: "mono-stack-1",
          q: "각 원소의 오른쪽에서 처음 나오는, 그 원소보다 큰 수를 리스트로 돌려주세요. 없으면 -1입니다.",
          sig: "def solution(arr):",
          tests: [
            ["[3, 5, 2, 7]", "[5, 7, 7, -1]"],
            ["[9, 1, 9]", "[-1, 9, -1]"],
            ["[1]", "[-1]"],
          ],
          hint: "예시를 보지 않고 다시 짜 보세요. 같은 값은 '큰 수'가 아니라는 점(<)에 주의.",
          answer: t`
            def solution(arr):
                ans = [-1] * len(arr)
                stack = []
                for i, x in enumerate(arr):
                    while stack and arr[stack[-1]] < x:
                        ans[stack.pop()] = x
                    stack.append(i)
                return ans
          `,
        },
      ],
    },
    {
      id: "heap",
      title: "힙: 가장 작은 것을 계속 꺼낼 때",
      body: t`
        - \`import heapq\`. 리스트 하나를 힙으로 씁니다: \`heapq.heappush(h, x)\`, \`heapq.heappop(h)\`(가장 작은 것), \`h[0]\` 보기
        - 이미 있는 리스트는 \`heapq.heapify(arr)\`로 한 번에 힙으로
        - **최대 힙**은 따로 없습니다. \`-x\`를 넣고, 꺼낸 값에 다시 \`-\`
        - 튜플을 넣으면 첫 원소로 비교합니다: \`(우선순위, 값)\`
        - "매번 가장 작은/큰 것을 꺼내고 다시 넣기"를 정렬로 하면 매번 O(n log n), 힙이면 O(log n)
      `,
      example: t`
        import heapq

        h = []
        for x in [5, 1, 4, 2]:
            heapq.heappush(h, x)
        print(heapq.heappop(h), heapq.heappop(h), h[0])

        mx = []
        for x in [5, 1, 4]:
            heapq.heappush(mx, -x)
        print(-heapq.heappop(mx))   # 5

        tasks = [(3, "c"), (1, "a"), (2, "b")]
        heapq.heapify(tasks)
        print(heapq.heappop(tasks))
      `,
      tasks: [
        {
          id: "heap-1",
          q: "카드 묶음들의 크기가 주어집니다. 두 묶음을 합치는 비용은 두 크기의 합입니다. 모두 하나로 합치는 최소 비용을 돌려주세요.",
          sig: "def solution(sizes):",
          tests: [
            ["[10, 20, 40]", "100"],
            ["[5]", "0"],
            ["[1, 1, 1, 1]", "8"],
          ],
          hint: "매번 가장 작은 두 개를 꺼내 합치고, 합친 것을 다시 넣습니다.",
          answer: t`
            import heapq

            def solution(sizes):
                h = sizes[:]
                heapq.heapify(h)
                cost = 0
                while len(h) > 1:
                    merged = heapq.heappop(h) + heapq.heappop(h)
                    cost += merged
                    heapq.heappush(h, merged)
                return cost
          `,
        },
        {
          id: "heap-2",
          q: "명령 리스트를 처리합니다. 양수면 그 수를 넣고, 0이면 가장 큰 수를 꺼내 결과에 적습니다(비어 있으면 0을 적음). 결과 리스트를 돌려주세요.",
          sig: "def solution(cmds):",
          tests: [
            ["[3, 1, 0, 5, 0, 0, 0]", "[3, 5, 1, 0]"],
            ["[0]", "[0]"],
          ],
          hint: "최대 힙: -x를 넣고 -heappop",
          answer: t`
            import heapq

            def solution(cmds):
                h = []
                out = []
                for x in cmds:
                    if x > 0:
                        heapq.heappush(h, -x)
                    else:
                        out.append(-heapq.heappop(h) if h else 0)
                return out
          `,
        },
      ],
    },
  ],
};

export const brute: Part = {
  id: "brute",
  title: "완전탐색과 백트래킹",
  week: 2,
  intro: "입력이 작으면 다 해 보는 게 정답입니다. 다 해 보는 코드를 막힘없이 쓰는 연습입니다.",
  drills: [
    {
      id: "brute-pair",
      title: "모든 쌍: 이중 for",
      body: t`
        - 서로 다른 두 위치 i < j: \`for i in range(n):\` 안에 \`for j in range(i + 1, n):\`
        - 순서가 다른 쌍도 따로 세려면 j를 0부터 돌리고 \`i != j\`만 거릅니다.
        - n이 수천 정도면 이중 for(수백만 번)도 괜찮고, 10만이면 안 됩니다(시간 복잡도 감 잡기 참고).
      `,
      example: t`
        arr = [1, 2, 3, 4]
        n = len(arr)
        for i in range(n):
            for j in range(i + 1, n):
                print((arr[i], arr[j]), end=" ")
      `,
      tasks: [
        {
          id: "brute-pair-1",
          q: "서로 다른 두 위치의 수를 더해 만들 수 있는 모든 수를 중복 없이 오름차순으로 돌려주세요.",
          sig: "def solution(numbers):",
          tests: [
            ["[2, 1, 3, 4, 1]", "[2, 3, 4, 5, 6, 7]"],
            ["[5, 0, 2, 7]", "[2, 5, 7, 9, 12]"],
          ],
          hint: "이중 for로 합을 set에 넣고 sorted",
          answer: t`
            def solution(numbers):
                sums = set()
                for i in range(len(numbers)):
                    for j in range(i + 1, len(numbers)):
                        sums.add(numbers[i] + numbers[j])
                return sorted(sums)
          `,
        },
      ],
    },
    {
      id: "itertools",
      title: "순열, 조합, 중복순열: itertools",
      body: t`
        - \`from itertools import permutations, combinations, product\`
        - \`permutations(arr, r)\`: r개를 **순서 있게** (12와 21이 다름)
        - \`combinations(arr, r)\`: r개를 **순서 없이** (뽑기만)
        - \`product(arr, repeat=r)\`: 같은 걸 다시 골라도 됨 (자물쇠 번호, 'AEIOU'로 만드는 단어)
        - 결과는 튜플입니다. 문자열로 붙이려면 \`"".join(p)\`. 개수만 필요하면 \`math.comb(n, r)\`, \`math.perm(n, r)\`
      `,
      example: t`
        from itertools import permutations, combinations, product

        print(list(permutations([1, 2, 3], 2)))
        print(list(combinations([1, 2, 3], 2)))
        print(["".join(p) for p in product("AB", repeat=2)])
        for r in range(1, 3):
            for p in permutations("123", r):
                print(int("".join(p)), end=" ")
      `,
      tasks: [
        {
          id: "itertools-1",
          q: "서로 다른 세 위치의 수를 골라 합이 0이 되는 경우의 수를 돌려주세요.",
          sig: "def solution(numbers):",
          tests: [
            ["[-2, 3, 0, 2, -5]", "2"],
            ["[-3, -2, -1, 0, 1, 2, 3]", "5"],
            ["[-1, 1, -1, 1]", "0"],
          ],
          hint: "combinations(numbers, 3)은 위치가 다른 세 개를 고릅니다(값이 같아도 따로).",
          answer: t`
            from itertools import combinations

            def solution(numbers):
                return sum(1 for c in combinations(numbers, 3) if sum(c) == 0)
          `,
        },
        {
          id: "itertools-2",
          q: "숫자 카드가 문자열 `numbers`로 주어집니다(예: `'17'`). 카드를 1장 이상 골라 늘어놓아 만들 수 있는 서로 다른 수 중 소수가 몇 개인지 돌려주세요. `'011'`은 11입니다.",
          sig: "def solution(numbers):",
          tests: [
            ["'17'", "3"],
            ["'011'", "2"],
          ],
          hint: "r = 1..len마다 permutations → int로 바꿔 set에 모으면 '011'과 '11'이 하나가 됩니다. 소수 판별은 2부터 √x까지 나눠 보기.",
          answer: t`
            from itertools import permutations

            def is_prime(x):
                if x < 2:
                    return False
                i = 2
                while i * i <= x:
                    if x % i == 0:
                        return False
                    i += 1
                return True

            def solution(numbers):
                made = set()
                for r in range(1, len(numbers) + 1):
                    for p in permutations(numbers, r):
                        made.add(int("".join(p)))
                return sum(1 for x in made if is_prime(x))
          `,
        },
      ],
    },
    {
      id: "bitmask",
      title: "모든 부분집합: 비트마스크",
      body: t`
        - n개 원소의 부분집합은 2ⁿ개. 0부터 \`2ⁿ - 1\`까지의 수 \`mask\`를 "i번째를 골랐나"의 표로 씁니다.
        - \`for mask in range(1 << n):\` 안에서 \`if mask >> i & 1:\` 이면 i번째 원소를 고른 것
        - n이 20 정도까지 됩니다(약 100만 개). 공집합(mask = 0)을 넣을지 빼먹지 마세요.
      `,
      example: t`
        arr = ["a", "b", "c"]
        n = len(arr)
        for mask in range(1 << n):
            picked = [arr[i] for i in range(n) if mask >> i & 1]
            print(format(mask, "03b"), picked)
      `,
      tasks: [
        {
          id: "bitmask-1",
          q: "원소를 1개 이상 골라 합이 `s`가 되는 부분집합의 개수를 돌려주세요(위치가 다르면 다른 원소입니다).",
          sig: "def solution(arr, s):",
          tests: [
            ["[-7, -3, -2, 5, 8], 0", "1"],
            ["[1, 1, 1], 2", "3"],
            ["[0], 0", "1"],
          ],
          hint: "mask를 1부터 돌리면 공집합이 빠집니다.",
          answer: t`
            def solution(arr, s):
                n = len(arr)
                cnt = 0
                for mask in range(1, 1 << n):
                    if sum(arr[i] for i in range(n) if mask >> i & 1) == s:
                        cnt += 1
                return cnt
          `,
        },
      ],
    },
    {
      id: "backtrack",
      title: "재귀로 직접 고르기: 백트래킹",
      body: t`
        - 틀: **고르고(path에 넣기) → 재귀 → 되돌리기(pop)**
        - 조합은 \`start\`부터만 고르게 해서 순서를 고정하고, 순열은 \`used\` 배열로 이미 쓴 것을 거릅니다.
        - 결과에 넣을 땐 복사본 \`path[:]\`을 넣습니다. 그냥 \`path\`를 넣으면 나중에 다 비어 있습니다.
        - 가망 없는 가지를 일찍 끊는 것(가지치기)이 백트래킹의 핵심입니다.
      `,
      example: t`
        def combos(n, m):
            out = []
            path = []

            def go(start):
                if len(path) == m:
                    out.append(path[:])
                    return
                for x in range(start, n + 1):
                    path.append(x)
                    go(x + 1)
                    path.pop()

            go(1)
            return out

        print(combos(4, 2))
      `,
      tasks: [
        {
          id: "backtrack-1",
          q: "1부터 `n`까지의 수로 길이 `m`인 순열(같은 수 두 번 금지)을 사전순 리스트로 돌려주세요. itertools 없이 재귀로 짜 보세요.",
          sig: "def solution(n, m):",
          tests: [
            ["3, 2", "[[1, 2], [1, 3], [2, 1], [2, 3], [3, 1], [3, 2]]"],
            ["2, 2", "[[1, 2], [2, 1]]"],
            ["1, 1", "[[1]]"],
          ],
          hint: "used = [False] * (n + 1). 1부터 n까지 돌며 안 쓴 것만 고르고, 돌아오면 used를 다시 False로.",
          answer: t`
            def solution(n, m):
                out = []
                path = []
                used = [False] * (n + 1)

                def go():
                    if len(path) == m:
                        out.append(path[:])
                        return
                    for x in range(1, n + 1):
                        if used[x]:
                            continue
                        used[x] = True
                        path.append(x)
                        go()
                        path.pop()
                        used[x] = False

                go()
                return out
          `,
        },
        {
          id: "backtrack-2",
          q: "괄호 `n`쌍으로 만들 수 있는 올바른 괄호 문자열을 모두 사전순으로 돌려주세요(`'('`가 `')'`보다 앞).",
          sig: "def solution(n):",
          tests: [
            ["1", "['()']"],
            ["2", "['(())', '()()']"],
            ["3", "['((()))', '(()())', '(())()', '()(())', '()()()']"],
          ],
          hint: "여는 괄호를 쓴 수 o, 닫는 괄호 수 c. o < n이면 '(' 가능, c < o이면 ')' 가능. '('를 먼저 시도하면 저절로 사전순.",
          answer: t`
            def solution(n):
                out = []

                def go(s, o, c):
                    if len(s) == 2 * n:
                        out.append(s)
                        return
                    if o < n:
                        go(s + "(", o + 1, c)
                    if c < o:
                        go(s + ")", o, c + 1)

                go("", 0, 0)
                return out
          `,
        },
      ],
    },
  ],
};

export const graph: Part = {
  id: "graph",
  title: "DFS와 BFS",
  week: 3,
  intro: "그래프 만들기, visited, 큐. BFS는 안 보고 5분 안에 칠 수 있을 때까지 반복하세요.",
  drills: [
    {
      id: "graph-build",
      title: "그래프 만들기: 인접 리스트",
      body: t`
        - 노드가 1~n이면 \`graph = [[] for _ in range(n + 1)]\` (0번 칸은 비워 두면 번호가 그대로 맞습니다)
        - 양방향 간선 \`[a, b]\`: \`graph[a].append(b)\`, \`graph[b].append(a)\` 둘 다
        - "작은 번호부터 방문" 조건이 있으면 이웃 리스트를 정렬합니다.
        - 격자도 그래프입니다. 칸이 노드, 상하좌우가 간선이라 따로 만들지 않고 dr, dc로 이웃을 구합니다.
        - 노드가 문자열이면 \`defaultdict(list)\`
      `,
      example: t`
        n = 4
        edges = [[1, 2], [1, 3], [3, 4]]
        graph = [[] for _ in range(n + 1)]
        for a, b in edges:
            graph[a].append(b)
            graph[b].append(a)
        for v in range(1, n + 1):
            print(v, sorted(graph[v]))
      `,
      tasks: [
        {
          id: "graph-build-1",
          q: "노드 1~`n`과 양방향 간선 리스트 `edges`가 주어집니다. 노드 1부터 n까지 각 노드의 이웃을 오름차순으로 담은 리스트를 돌려주세요(결과의 0번 원소가 노드 1).",
          sig: "def solution(n, edges):",
          tests: [
            ["4, [[1, 2], [1, 3], [3, 4]]", "[[2, 3], [1], [1, 4], [3]]"],
            ["2, []", "[[], []]"],
          ],
          hint: "graph를 만든 뒤 [sorted(graph[v]) for v in range(1, n + 1)]",
          answer: t`
            def solution(n, edges):
                graph = [[] for _ in range(n + 1)]
                for a, b in edges:
                    graph[a].append(b)
                    graph[b].append(a)
                return [sorted(graph[v]) for v in range(1, n + 1)]
          `,
        },
      ],
    },
    {
      id: "dfs",
      title: "DFS: 재귀와 visited",
      body: t`
        - \`visited = [False] * (n + 1)\`. 들어가자마자 \`visited[v] = True\`, 안 간 이웃으로 재귀
        - 연결 요소 개수: 1~n을 돌며 아직 안 간 노드에서 DFS를 시작할 때마다 하나씩 셉니다.
        - 파이썬 재귀 한도는 기본 1000입니다. 깊어질 수 있으면 \`sys.setrecursionlimit(10**6)\` 또는 스택으로 바꿉니다.
        - 함수 안의 함수에서 바깥 변수에 \`+=\` 하려면 \`nonlocal\`이 필요합니다(리스트에 append는 괜찮음).
      `,
      example: t`
        graph = {1: [2, 3], 2: [1, 4], 3: [1], 4: [2]}
        visited = set()
        order = []

        def dfs(v):
            visited.add(v)
            order.append(v)
            for nxt in graph[v]:
                if nxt not in visited:
                    dfs(nxt)

        dfs(1)
        print(order)   # [1, 2, 4, 3]

        # 스택으로 (재귀 한도 걱정 없음, 방문 순서는 조금 다를 수 있음)
        seen, stack = set(), [1]
        while stack:
            v = stack.pop()
            if v in seen:
                continue
            seen.add(v)
            stack.extend(graph[v])
        print(seen)
      `,
      tasks: [
        {
          id: "dfs-1",
          q: "노드 1~`n`, 양방향 간선 `edges`. 1번에서 시작해 DFS로 방문하는 순서를 돌려주세요. 이웃은 번호가 작은 것부터 방문합니다.",
          sig: "def solution(n, edges):",
          tests: [
            ["4, [[1, 2], [1, 3], [2, 4], [3, 4]]", "[1, 2, 4, 3]"],
            ["3, [[2, 3]]", "[1]"],
            ["5, [[1, 5], [1, 2], [2, 3], [3, 1]]", "[1, 2, 3, 5]"],
          ],
          hint: "인접 리스트를 만든 뒤 각 리스트를 sort()",
          answer: t`
            def solution(n, edges):
                graph = [[] for _ in range(n + 1)]
                for a, b in edges:
                    graph[a].append(b)
                    graph[b].append(a)
                for g in graph:
                    g.sort()
                visited = [False] * (n + 1)
                order = []

                def dfs(v):
                    visited[v] = True
                    order.append(v)
                    for nxt in graph[v]:
                        if not visited[nxt]:
                            dfs(nxt)

                dfs(1)
                return order
          `,
        },
        {
          id: "dfs-2",
          q: "노드 1~`n`, 양방향 간선 `edges`. 서로 연결된 덩어리(연결 요소)가 몇 개인지 돌려주세요.",
          sig: "def solution(n, edges):",
          tests: [
            ["6, [[1, 2], [2, 5], [5, 1], [3, 4], [4, 6]]", "2"],
            ["3, []", "3"],
            ["1, []", "1"],
          ],
          hint: "for v in range(1, n + 1): 안 간 곳이면 dfs(v) 하고 count += 1",
          answer: t`
            def solution(n, edges):
                graph = [[] for _ in range(n + 1)]
                for a, b in edges:
                    graph[a].append(b)
                    graph[b].append(a)
                visited = [False] * (n + 1)

                def dfs(v):
                    visited[v] = True
                    for nxt in graph[v]:
                        if not visited[nxt]:
                            dfs(nxt)

                count = 0
                for v in range(1, n + 1):
                    if not visited[v]:
                        dfs(v)
                        count += 1
                return count
          `,
        },
      ],
    },
    {
      id: "bfs",
      title: "BFS: 가까운 곳부터, 최단 거리",
      body: t`
        - 간선 길이가 모두 같을 때 **최단 거리는 BFS**입니다.
        - \`dist = [-1] * (n + 1)\`로 "안 감"과 거리를 한 번에 기록합니다. 시작점은 0.
        - 큐에서 꺼낸 v의 이웃 중 \`dist == -1\`인 곳에 \`dist[v] + 1\`을 적고 큐에 넣습니다.
        - 방문 표시는 **넣을 때** 합니다. 꺼낼 때 하면 같은 노드가 큐에 여러 번 들어갑니다.
      `,
      example: t`
        from collections import deque

        graph = {1: [2, 3], 2: [1, 4], 3: [1, 4], 4: [2, 3, 5], 5: [4]}
        dist = {v: -1 for v in graph}
        dist[1] = 0
        q = deque([1])
        while q:
            v = q.popleft()
            for nxt in graph[v]:
                if dist[nxt] == -1:
                    dist[nxt] = dist[v] + 1
                    q.append(nxt)
        print(dist)
      `,
      tasks: [
        {
          id: "bfs-1",
          q: "노드 1~`n`, 양방향 간선 `edges`. 1번에서 각 노드(1~n)까지 최단 거리(간선 수)를 리스트로 돌려주세요. 못 가면 -1입니다.",
          sig: "def solution(n, edges):",
          tests: [
            ["5, [[1, 2], [1, 3], [2, 4], [4, 5]]", "[0, 1, 1, 2, 3]"],
            ["3, [[1, 2]]", "[0, 1, -1]"],
            ["4, [[1, 2], [2, 3], [3, 4], [1, 4]]", "[0, 1, 2, 1]"],
          ],
          hint: "결과는 dist[1:]",
          answer: t`
            from collections import deque

            def solution(n, edges):
                graph = [[] for _ in range(n + 1)]
                for a, b in edges:
                    graph[a].append(b)
                    graph[b].append(a)
                dist = [-1] * (n + 1)
                dist[1] = 0
                q = deque([1])
                while q:
                    v = q.popleft()
                    for nxt in graph[v]:
                        if dist[nxt] == -1:
                            dist[nxt] = dist[v] + 1
                            q.append(nxt)
                return dist[1:]
          `,
        },
      ],
    },
    {
      id: "grid-bfs",
      title: "격자 BFS: 미로 최단 거리",
      body: t`
        - 노드가 칸 \`(r, c)\`, 이웃이 상하좌우인 BFS입니다. \`dist = [[-1] * m for _ in range(n)]\`
        - 큐에는 \`(r, c)\` 튜플을 넣습니다. 이웃은 범위 검사 → 벽 검사 → \`dist == -1\` 검사 순서로 거릅니다.
        - "지나는 칸 수"인지 "이동 횟수"인지 문제를 꼭 확인하세요. 시작 칸을 1로 두느냐 0으로 두느냐의 차이입니다.
      `,
      example: t`
        from collections import deque

        maze = ["..#", "#..", "#.."]
        n, m = len(maze), len(maze[0])
        dist = [[-1] * m for _ in range(n)]
        dist[0][0] = 1
        q = deque([(0, 0)])
        while q:
            r, c = q.popleft()
            for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < m and maze[nr][nc] == "." and dist[nr][nc] == -1:
                    dist[nr][nc] = dist[r][c] + 1
                    q.append((nr, nc))
        for row in dist:
            print(row)
      `,
      tasks: [
        {
          id: "grid-bfs-1",
          q: "`maze`는 문자열 리스트이고 `'.'`은 길, `'#'`은 벽입니다. 왼쪽 위에서 오른쪽 아래까지 상하좌우로 움직일 때 지나는 최소 칸 수(시작과 끝 포함)를 돌려주세요. 못 가면 -1입니다.",
          sig: "def solution(maze):",
          tests: [
            ["['..#', '#..', '#..']", "5"],
            ["['.#', '#.']", "-1"],
            ["['.']", "1"],
            ["['....', '.##.', '....']", "6"],
          ],
          hint: "예시를 보지 않고 짜 보세요. 답은 dist[n - 1][m - 1]",
          answer: t`
            from collections import deque

            def solution(maze):
                n, m = len(maze), len(maze[0])
                dist = [[-1] * m for _ in range(n)]
                dist[0][0] = 1
                q = deque([(0, 0)])
                while q:
                    r, c = q.popleft()
                    for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        nr, nc = r + dr, c + dc
                        if 0 <= nr < n and 0 <= nc < m and maze[nr][nc] == "." and dist[nr][nc] == -1:
                            dist[nr][nc] = dist[r][c] + 1
                            q.append((nr, nc))
                return dist[n - 1][m - 1]
          `,
        },
      ],
    },
    {
      id: "flood",
      title: "영역 세기: 섬의 개수와 크기",
      body: t`
        - 모든 칸을 돌다가 **아직 안 간 땅**을 만나면, 거기서 BFS/DFS로 이어진 땅을 전부 방문 처리합니다. 그게 영역 하나입니다.
        - 영역 크기는 그 탐색에서 방문한 칸 수입니다.
        - visited 격자를 따로 두거나, 원본을 고쳐도 되는 문제면 방문한 땅을 물로 바꿔 버리기도 합니다.
      `,
      example: t`
        from collections import deque

        grid = ["110", "010", "001"]
        n, m = len(grid), len(grid[0])
        seen = [[False] * m for _ in range(n)]
        sizes = []
        for r in range(n):
            for c in range(m):
                if grid[r][c] == "1" and not seen[r][c]:
                    seen[r][c] = True
                    q = deque([(r, c)])
                    size = 0
                    while q:
                        y, x = q.popleft()
                        size += 1
                        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                            ny, nx = y + dy, x + dx
                            if 0 <= ny < n and 0 <= nx < m and grid[ny][nx] == "1" and not seen[ny][nx]:
                                seen[ny][nx] = True
                                q.append((ny, nx))
                    sizes.append(size)
        print(len(sizes), sizes)
      `,
      tasks: [
        {
          id: "flood-1",
          q: "`grid`는 `'1'`(땅)과 `'0'`(물)으로 된 문자열 리스트입니다. 상하좌우로 이어진 땅을 섬 하나로 볼 때, 섬들의 크기를 오름차순 리스트로 돌려주세요.",
          sig: "def solution(grid):",
          tests: [
            ["['110', '010', '001']", "[1, 3]"],
            ["['000']", "[]"],
            ["['111', '101', '111']", "[8]"],
            ["['101', '010', '101']", "[1, 1, 1, 1, 1]"],
          ],
          hint: "칸마다: 땅이고 안 갔으면 탐색 시작 → 크기를 sizes에 → 마지막에 sorted",
          answer: t`
            def solution(grid):
                n, m = len(grid), len(grid[0])
                seen = [[False] * m for _ in range(n)]
                sizes = []
                for r in range(n):
                    for c in range(m):
                        if grid[r][c] != "1" or seen[r][c]:
                            continue
                        seen[r][c] = True
                        stack = [(r, c)]
                        size = 0
                        while stack:
                            y, x = stack.pop()
                            size += 1
                            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                                ny, nx = y + dy, x + dx
                                if 0 <= ny < n and 0 <= nx < m and grid[ny][nx] == "1" and not seen[ny][nx]:
                                    seen[ny][nx] = True
                                    stack.append((ny, nx))
                        sizes.append(size)
                return sorted(sizes)
          `,
        },
      ],
    },
    {
      id: "union-find",
      title: "같은 무리인가: 유니온 파인드",
      body: t`
        - \`parent[i] = i\`로 시작. \`find(x)\`는 x의 대표를 찾고, \`union(a, b)\`는 두 대표를 이어 붙입니다.
        - \`find\`에서 지나온 노드를 대표에 바로 붙이면(경로 압축) 거의 O(1)이 됩니다.
        - 간선을 하나씩 추가하면서 "이미 같은 무리였나"를 물으면 사이클을 찾을 수 있습니다(최소 신장 트리, 크루스칼).
      `,
      example: t`
        parent = list(range(6))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]   # 경로 압축(절반씩)
                x = parent[x]
            return x

        def union(a, b):
            ra, rb = find(a), find(b)
            if ra == rb:
                return False   # 이미 같은 무리
            parent[rb] = ra
            return True

        print(union(0, 1), union(1, 2), union(0, 2))   # True True False
        print(find(2) == find(0), find(3) == find(0))
      `,
      tasks: [
        {
          id: "union-find-1",
          q: "노드 0~`n-1`에 무방향 간선 `edges`를 순서대로 하나씩 추가합니다. 처음으로 사이클이 생기는 간선이 몇 번째(1부터)인지 돌려주세요. 끝까지 안 생기면 0입니다.",
          sig: "def solution(n, edges):",
          tests: [
            ["6, [[0, 1], [1, 2], [2, 3], [5, 4], [0, 4]]", "0"],
            ["6, [[0, 1], [1, 2], [1, 3], [0, 3], [4, 3], [2, 5]]", "4"],
            ["3, [[0, 1], [1, 2], [2, 0]]", "3"],
          ],
          hint: "union이 False(이미 같은 무리)를 돌려주는 순간의 번호",
          answer: t`
            def solution(n, edges):
                parent = list(range(n))

                def find(x):
                    while parent[x] != x:
                        parent[x] = parent[parent[x]]
                        x = parent[x]
                    return x

                for i, (a, b) in enumerate(edges, 1):
                    ra, rb = find(a), find(b)
                    if ra == rb:
                        return i
                    parent[rb] = ra
                return 0
          `,
        },
      ],
    },
    {
      id: "dijkstra",
      title: "가중치가 있으면: 다익스트라",
      body: t`
        - 간선마다 길이가 다르면 BFS 대신 다익스트라입니다(길이는 0 이상).
        - 힙에 \`(지금까지 거리, 노드)\`를 넣고 가장 가까운 것부터 꺼냅니다.
        - 꺼낸 거리가 \`dist[v]\`보다 크면 이미 더 짧은 길로 처리한 것이니 건너뜁니다.
        - 처음 거리는 \`float("inf")\` 또는 아주 큰 정수
      `,
      example: t`
        import heapq

        graph = {1: [(2, 4), (3, 1)], 2: [(4, 5)], 3: [(2, 2)], 4: []}
        INF = float("inf")
        dist = {v: INF for v in graph}
        dist[1] = 0
        h = [(0, 1)]
        while h:
            d, v = heapq.heappop(h)
            if d > dist[v]:
                continue
            for nxt, w in graph[v]:
                if d + w < dist[nxt]:
                    dist[nxt] = d + w
                    heapq.heappush(h, (d + w, nxt))
        print(dist)   # {1: 0, 2: 3, 3: 1, 4: 8}
      `,
      tasks: [
        {
          id: "dijkstra-1",
          q: "노드 1~`n`, **방향** 간선 `[출발, 도착, 길이]` 리스트 `edges`. 1번에서 각 노드(1~n)까지 최단 거리를 리스트로 돌려주세요. 못 가면 -1입니다.",
          sig: "def solution(n, edges):",
          tests: [
            ["4, [[1, 2, 4], [1, 3, 1], [3, 2, 2], [2, 4, 5]]", "[0, 3, 1, 8]"],
            ["2, []", "[0, -1]"],
            ["3, [[1, 2, 10], [1, 3, 1], [3, 2, 1], [2, 1, 1]]", "[0, 2, 1]"],
          ],
          hint: "graph[a].append((b, w)), 마지막에 inf를 -1로 바꿉니다.",
          answer: t`
            import heapq

            def solution(n, edges):
                graph = [[] for _ in range(n + 1)]
                for a, b, w in edges:
                    graph[a].append((b, w))
                INF = float("inf")
                dist = [INF] * (n + 1)
                dist[1] = 0
                h = [(0, 1)]
                while h:
                    d, v = heapq.heappop(h)
                    if d > dist[v]:
                        continue
                    for nxt, w in graph[v]:
                        if d + w < dist[nxt]:
                            dist[nxt] = d + w
                            heapq.heappush(h, (d + w, nxt))
                return [d if d != INF else -1 for d in dist[1:]]
          `,
        },
      ],
    },
  ],
};
