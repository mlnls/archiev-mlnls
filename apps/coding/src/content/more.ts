import { t, type Part } from "./types";

export const range: Part = {
  id: "range",
  title: "이분 탐색, 투 포인터, 누적합",
  intro: "이중 for가 너무 느릴 때 꺼내는 세 가지 도구입니다. 정렬되어 있거나 연속 구간을 다룰 때 떠올리세요.",
  drills: [
    {
      id: "bisect",
      title: "정렬된 리스트에서 위치 찾기: bisect",
      body: t`
        - \`from bisect import bisect_left, bisect_right\` (리스트가 **정렬되어 있어야** 합니다)
        - \`bisect_left(a, x)\`: x **이상**이 처음 나오는 위치, \`bisect_right(a, x)\`: x **초과**가 처음 나오는 위치
        - x의 개수 \`bisect_right(a, x) - bisect_left(a, x)\`, lo 이상 hi 이하의 개수 \`bisect_right(a, hi) - bisect_left(a, lo)\`
        - 정렬을 유지하며 넣기 \`insort(a, x)\`
      `,
      example: t`
        from bisect import bisect_left, bisect_right

        a = [1, 3, 3, 3, 5, 8]
        print(bisect_left(a, 3), bisect_right(a, 3))   # 1 4
        print(bisect_right(a, 3) - bisect_left(a, 3))  # 3이 3개
        print(bisect_left(a, 4))                       # 4가 들어갈 자리 4
        print(bisect_right(a, 5) - bisect_left(a, 2))  # 2 이상 5 이하 4개
      `,
      tasks: [
        {
          id: "bisect-1",
          q: "정렬된 `arr`와 질문 리스트 `qs`가 주어집니다. 각 질문 `[lo, hi]`마다 `lo` 이상 `hi` 이하인 값의 개수를 리스트로 돌려주세요.",
          sig: "def solution(arr, qs):",
          tests: [
            ["[1, 3, 3, 5, 8], [[3, 5], [0, 1], [6, 7]]", "[3, 1, 0]"],
            ["[2], [[2, 2]]", "[1]"],
          ],
          hint: "bisect_right(arr, hi) - bisect_left(arr, lo)",
          answer: t`
            from bisect import bisect_left, bisect_right

            def solution(arr, qs):
                return [bisect_right(arr, hi) - bisect_left(arr, lo) for lo, hi in qs]
          `,
        },
      ],
    },
    {
      id: "binary-search",
      title: "이분 탐색 직접 짜기",
      body: t`
        - 값 찾기: \`lo, hi = 0, len(a) - 1\`, \`while lo <= hi:\` 안에서 \`mid = (lo + hi) // 2\`, 같으면 끝, 작으면 \`lo = mid + 1\`, 크면 \`hi = mid - 1\`
        - "조건을 만족하는 가장 작은 값" 틀(이게 더 자주 쓰입니다):
        - \`while lo < hi:\` 에서 \`mid = (lo + hi) // 2\`, 조건을 만족하면 \`hi = mid\`, 아니면 \`lo = mid + 1\`. 끝나면 \`lo\`가 답
        - 무한 루프는 거의 항상 \`lo = mid\`(+1을 빼먹음)에서 납니다.
      `,
      example: t`
        a = [1, 3, 5, 7, 9, 11]
        # 7 이상이 처음 나오는 위치 (bisect_left와 같음)
        lo, hi = 0, len(a)
        while lo < hi:
            mid = (lo + hi) // 2
            if a[mid] >= 7:
                hi = mid
            else:
                lo = mid + 1
        print(lo)   # 3
      `,
      tasks: [
        {
          id: "binary-search-1",
          q: "정렬된 `arr`에서 `x`의 인덱스를 돌려주세요. 없으면 -1입니다. bisect 없이 이분 탐색으로 짜 보세요.",
          sig: "def solution(arr, x):",
          tests: [
            ["[1, 3, 5, 7, 9], 7", "3"],
            ["[1, 3], 2", "-1"],
            ["[4], 4", "0"],
            ["[1, 2, 3, 4, 5, 6], 1", "0"],
          ],
          hint: "while lo <= hi 틀",
          answer: t`
            def solution(arr, x):
                lo, hi = 0, len(arr) - 1
                while lo <= hi:
                    mid = (lo + hi) // 2
                    if arr[mid] == x:
                        return mid
                    if arr[mid] < x:
                        lo = mid + 1
                    else:
                        hi = mid - 1
                return -1
          `,
        },
      ],
    },
    {
      id: "param-search",
      title: "답을 정해 놓고 되나 확인하기",
      body: t`
        - "가능한 최댓값/최솟값"을 묻는데 답의 범위가 아주 크면(10억) 의심하세요.
        - 질문을 "답이 h라면 되나?"라는 예/아니오로 바꿉니다. 이 확인이 h에 따라 한쪽으로만 바뀌면(단조), 답을 이분 탐색합니다.
        - 확인 함수 \`ok(h)\`를 먼저 따로 짜고, 그다음 lo/hi 틀에 끼웁니다.
      `,
      example: t`
        trees = [20, 15, 10, 17]
        need = 7

        def ok(h):   # 높이 h로 자르면 need 이상 얻나?
            return sum(t - h for t in trees if t > h) >= need

        lo, hi = 0, max(trees)
        while lo < hi:
            mid = (lo + hi + 1) // 2   # 최댓값을 찾을 땐 위로 반올림
            if ok(mid):
                lo = mid
            else:
                hi = mid - 1
        print(lo)   # 15
      `,
      tasks: [
        {
          id: "param-search-1",
          q: "나무 높이 리스트 `trees`와 필요한 길이 `m`. 절단기 높이를 `H`로 하면 `H`보다 긴 나무에서 `높이 - H`씩 얻습니다. `m` 이상 얻을 수 있는 `H`의 최댓값을 돌려주세요.",
          sig: "def solution(trees, m):",
          tests: [
            ["[20, 15, 10, 17], 7", "15"],
            ["[4, 42, 40, 26, 46], 20", "36"],
            ["[1], 1", "0"],
          ],
          hint: "예시의 틀. 최댓값을 찾을 때 mid = (lo + hi + 1) // 2로 해야 lo = mid에서 멈추지 않습니다.",
          answer: t`
            def solution(trees, m):
                lo, hi = 0, max(trees)
                while lo < hi:
                    mid = (lo + hi + 1) // 2
                    if sum(t - mid for t in trees if t > mid) >= m:
                        lo = mid
                    else:
                        hi = mid - 1
                return lo
          `,
        },
        {
          id: "param-search-2",
          q: "심사관마다 한 사람을 심사하는 데 걸리는 시간 `times`가 다릅니다. `n`명을 모두 심사하는 데 걸리는 최소 시간을 돌려주세요. 한 심사관은 한 번에 한 사람만 심사합니다.",
          sig: "def solution(n, times):",
          tests: [
            ["6, [7, 10]", "28"],
            ["1, [5]", "5"],
            ["3, [1, 1, 1]", "1"],
          ],
          hint: "시간 T 안에 심사할 수 있는 사람 수는 sum(T // t). 이게 n 이상인 가장 작은 T",
          answer: t`
            def solution(n, times):
                lo, hi = 1, min(times) * n
                while lo < hi:
                    mid = (lo + hi) // 2
                    if sum(mid // t for t in times) >= n:
                        hi = mid
                    else:
                        lo = mid + 1
                return lo
          `,
        },
      ],
    },
    {
      id: "two-pointer",
      title: "투 포인터",
      body: t`
        - **정렬된** 배열에서 두 수의 합: 왼쪽 끝 \`l\`, 오른쪽 끝 \`r\`. 합이 작으면 \`l += 1\`, 크면 \`r -= 1\`
        - **양수** 배열의 연속 구간 합: 시작 \`s\`와 끝 \`e\`를 둘 다 앞으로만 움직입니다. 합이 모자라면 e를 늘리고, 넘치면 s를 줄입니다.
        - 둘 다 이중 for의 O(n²)를 O(n)으로 바꿉니다.
      `,
      example: t`
        arr = [1, 2, 3, 4, 6, 8]
        target = 10
        l, r = 0, len(arr) - 1
        while l < r:
            s = arr[l] + arr[r]
            if s == target:
                print(arr[l], arr[r])
                l += 1
                r -= 1
            elif s < target:
                l += 1
            else:
                r -= 1
      `,
      tasks: [
        {
          id: "two-pointer-1",
          q: "양의 정수 리스트 `arr`에서 합이 정확히 `s`인 연속 구간의 개수를 돌려주세요.",
          sig: "def solution(arr, s):",
          tests: [
            ["[1, 1, 1, 1], 2", "3"],
            ["[1, 2, 3, 4, 2, 5, 3, 1, 1, 2], 5", "3"],
            ["[5], 1", "0"],
          ],
          hint: "e를 하나씩 늘리며 total += arr[e], total > s인 동안 total -= arr[st]; st += 1. 그다음 total == s면 센다.",
          answer: t`
            def solution(arr, s):
                cnt = 0
                total = 0
                st = 0
                for e in range(len(arr)):
                    total += arr[e]
                    while total > s:
                        total -= arr[st]
                        st += 1
                    if total == s:
                        cnt += 1
                return cnt
          `,
        },
        {
          id: "two-pointer-2",
          q: "오름차순으로 정렬된, 값이 모두 다른 `arr`에서 합이 `target`인 두 수의 쌍이 몇 개인지 돌려주세요.",
          sig: "def solution(arr, target):",
          tests: [
            ["[1, 2, 3, 4, 5, 6], 7", "3"],
            ["[1, 5], 3", "0"],
          ],
          hint: "예시 코드의 틀에서 print 대신 cnt += 1",
          answer: t`
            def solution(arr, target):
                cnt = 0
                l, r = 0, len(arr) - 1
                while l < r:
                    s = arr[l] + arr[r]
                    if s == target:
                        cnt += 1
                        l += 1
                        r -= 1
                    elif s < target:
                        l += 1
                    else:
                        r -= 1
                return cnt
          `,
        },
      ],
    },
    {
      id: "sliding",
      title: "슬라이딩 윈도우",
      body: t`
        - 길이 k인 구간을 한 칸씩 밀 때, 매번 다시 더하지 말고 **들어온 것 더하고 나간 것 빼기**
        - 길이가 정해지지 않은 창은 투 포인터처럼 오른쪽을 늘리다가 조건이 깨지면 왼쪽을 줄입니다. 창 안의 상태는 set이나 dict로 들고 다닙니다.
      `,
      example: t`
        arr = [3, -2, -4, -9, 0, 3, 7, 13, 8, -3]
        k = 2
        window = sum(arr[:k])
        best = window
        for i in range(k, len(arr)):
            window += arr[i] - arr[i - k]
            best = max(best, window)
        print(best)   # 21
      `,
      tasks: [
        {
          id: "sliding-1",
          q: "길이 `k`인 연속 구간 합 중 최댓값을 돌려주세요.",
          sig: "def solution(arr, k):",
          tests: [
            ["[3, -2, -4, -9, 0, 3, 7, 13, 8, -3], 2", "21"],
            ["[1, 2, 3], 3", "6"],
            ["[-1, -2], 1", "-1"],
          ],
          hint: "처음 합으로 best를 시작해야 음수만 있을 때도 맞습니다(0으로 시작하면 틀림).",
          answer: t`
            def solution(arr, k):
                window = sum(arr[:k])
                best = window
                for i in range(k, len(arr)):
                    window += arr[i] - arr[i - k]
                    best = max(best, window)
                return best
          `,
        },
        {
          id: "sliding-2",
          q: "같은 글자가 두 번 나오지 않는 가장 긴 연속 부분 문자열의 길이를 돌려주세요.",
          sig: "def solution(s):",
          tests: [
            ["'abcabcbb'", "3"],
            ["'bbbb'", "1"],
            ["''", "0"],
            ["'pwwkew'", "3"],
          ],
          hint: "창 안의 글자를 set으로. 새 글자가 이미 있으면 왼쪽에서 하나씩 빼면서 없앨 때까지 줄입니다.",
          answer: t`
            def solution(s):
                inside = set()
                best = 0
                left = 0
                for c in s:
                    while c in inside:
                        inside.remove(s[left])
                        left += 1
                    inside.add(c)
                    best = max(best, len(inside))
                return best
          `,
        },
      ],
    },
    {
      id: "prefix",
      title: "누적합",
      body: t`
        - \`prefix[0] = 0\`, \`prefix[i + 1] = prefix[i] + arr[i]\` (길이가 하나 더 깁니다)
        - 구간 \`[i, j]\`(0부터, 양 끝 포함)의 합 \`prefix[j + 1] - prefix[i]\`: 질문마다 O(1)
        - \`from itertools import accumulate\`, \`[0] + list(accumulate(arr))\`도 같습니다.
        - 2차원: \`P[r + 1][c + 1] = grid[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c]\`
      `,
      example: t`
        arr = [5, 4, 3, 2, 1]
        prefix = [0] * (len(arr) + 1)
        for i, x in enumerate(arr):
            prefix[i + 1] = prefix[i] + x
        print(prefix)                  # [0, 5, 9, 12, 14, 15]
        i, j = 1, 3
        print(prefix[j + 1] - prefix[i])   # 4 + 3 + 2 = 9
      `,
      tasks: [
        {
          id: "prefix-1",
          q: "`arr`와 질문 `qs`가 주어집니다. 질문 `[i, j]`(1부터 세고 양 끝 포함)마다 구간 합을 리스트로 돌려주세요.",
          sig: "def solution(arr, qs):",
          tests: [
            ["[5, 4, 3, 2, 1], [[1, 3], [2, 4], [5, 5]]", "[12, 9, 1]"],
            ["[7], [[1, 1]]", "[7]"],
          ],
          hint: "1부터 세는 [i, j]의 합은 prefix[j] - prefix[i - 1]",
          answer: t`
            def solution(arr, qs):
                prefix = [0]
                for x in arr:
                    prefix.append(prefix[-1] + x)
                return [prefix[j] - prefix[i - 1] for i, j in qs]
          `,
        },
        {
          id: "prefix-2",
          q: "격자 `grid`와 질문 `qs`. 질문 `[r1, c1, r2, c2]`(0부터, 양 끝 포함)마다 그 직사각형 안의 합을 리스트로 돌려주세요.",
          sig: "def solution(grid, qs):",
          tests: [
            ["[[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[0, 0, 1, 1], [1, 1, 2, 2], [0, 0, 2, 2]]", "[12, 28, 45]"],
            ["[[5]], [[0, 0, 0, 0]]", "[5]"],
          ],
          hint: "P를 (n+1)×(m+1)로. 합 = P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]",
          answer: t`
            def solution(grid, qs):
                n, m = len(grid), len(grid[0])
                P = [[0] * (m + 1) for _ in range(n + 1)]
                for r in range(n):
                    for c in range(m):
                        P[r + 1][c + 1] = grid[r][c] + P[r][c + 1] + P[r + 1][c] - P[r][c]
                return [P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1] for r1, c1, r2, c2 in qs]
          `,
        },
      ],
    },
  ],
};

export const dp: Part = {
  id: "dp",
  title: "DP",
  intro: "dp[i]가 무엇인지 한국어 문장으로 먼저 적으세요. 그 문장이 서면 점화식과 초기값은 따라옵니다.",
  drills: [
    {
      id: "dp-1d",
      title: "작은 답으로 큰 답 만들기",
      body: t`
        - 순서: ① \`dp[i]\`의 뜻을 문장으로 ② 점화식 ③ 초기값 ④ 채우는 순서(보통 작은 i부터)
        - 계단을 1칸 또는 2칸씩: "i번째 칸에 오는 방법 수"는 i-1에서 1칸 + i-2에서 2칸 → \`dp[i] = dp[i - 1] + dp[i - 2]\`
        - 답이 크다며 나머지를 구하라면 **매 단계마다** \`% MOD\` 합니다.
        - 최솟값 DP는 처음을 큰 값으로 채우고 \`min\`으로 갱신합니다.
      `,
      example: t`
        n = 10
        dp = [0] * (n + 1)
        dp[0], dp[1] = 1, 1
        for i in range(2, n + 1):
            dp[i] = dp[i - 1] + dp[i - 2]
        print(dp)
      `,
      tasks: [
        {
          id: "dp-1d-1",
          q: "계단 `n`칸을 한 번에 1칸 또는 2칸씩 오르는 방법의 수를 1234567로 나눈 나머지를 돌려주세요.",
          sig: "def solution(n):",
          tests: [
            ["4", "5"],
            ["3", "3"],
            ["1", "1"],
            ["2000", "694725"],
          ],
          hint: "dp[0] = dp[1] = 1. 더할 때마다 % 1234567",
          answer: t`
            def solution(n):
                MOD = 1234567
                a, b = 1, 1
                for _ in range(n - 1):
                    a, b = b, (a + b) % MOD
                return b
          `,
        },
        {
          id: "dp-1d-2",
          q: "정수 `x`에 할 수 있는 연산은 3으로 나누기(나누어떨어질 때), 2로 나누기(나누어떨어질 때), 1 빼기입니다. `x`를 1로 만드는 최소 연산 횟수를 돌려주세요.",
          sig: "def solution(x):",
          tests: [
            ["10", "3"],
            ["1", "0"],
            ["2", "1"],
            ["642", "10"],
          ],
          hint: "dp[i] = dp[i - 1] + 1에서 시작해, i % 2 == 0이면 dp[i // 2] + 1, i % 3 == 0이면 dp[i // 3] + 1과 min",
          answer: t`
            def solution(x):
                dp = [0] * (x + 1)
                for i in range(2, x + 1):
                    dp[i] = dp[i - 1] + 1
                    if i % 2 == 0:
                        dp[i] = min(dp[i], dp[i // 2] + 1)
                    if i % 3 == 0:
                        dp[i] = min(dp[i], dp[i // 3] + 1)
                return dp[x]
          `,
        },
      ],
    },
    {
      id: "memo",
      title: "재귀에 메모 붙이기: cache",
      body: t`
        - 점화식을 그대로 재귀로 쓰고, 같은 인자를 다시 계산하지 않게 결과를 기억합니다.
        - \`from functools import cache\`(3.9+) 또는 \`lru_cache(maxsize=None)\`를 함수 위에 붙이면 끝
        - 인자는 숫자, 문자열, 튜플만 됩니다(리스트는 안 됨).
        - 깊어지면 재귀 한도에 걸리니 \`sys.setrecursionlimit\`를 올리거나 반복문 DP로 바꿉니다.
      `,
      example: t`
        from functools import cache

        @cache
        def fib(n):
            if n < 2:
                return n
            return fib(n - 1) + fib(n - 2)

        print(fib(80))   # 메모가 없으면 끝나지 않습니다
      `,
      tasks: [
        {
          id: "memo-1",
          q: "정수 `n`을 1, 2, 3의 합으로 나타내는 방법의 수를 돌려주세요. 더하는 순서가 다르면 다른 방법입니다(1+2와 2+1은 다름).",
          sig: "def solution(n):",
          tests: [
            ["4", "7"],
            ["7", "44"],
            ["1", "1"],
            ["30", "53798080"],
          ],
          hint: "ways(n) = ways(n-1) + ways(n-2) + ways(n-3), ways(0) = 1, 음수는 0",
          answer: t`
            from functools import cache

            def solution(n):
                @cache
                def ways(k):
                    if k < 0:
                        return 0
                    if k == 0:
                        return 1
                    return ways(k - 1) + ways(k - 2) + ways(k - 3)

                return ways(n)
          `,
        },
      ],
    },
    {
      id: "dp-grid",
      title: "2차원 DP: 격자와 삼각형",
      body: t`
        - 오른쪽/아래로만 가는 경로 수: \`dp[r][c] = dp[r - 1][c] + dp[r][c - 1]\` (위에서 온 것 + 왼쪽에서 온 것)
        - 첫 행과 첫 열(r - 1이나 c - 1이 없는 곳)을 따로 처리하거나, 범위 검사로 0을 더합니다.
        - 장애물 칸은 0으로 둡니다.
      `,
      example: t`
        n, m = 3, 4
        dp = [[0] * m for _ in range(n)]
        dp[0][0] = 1
        for r in range(n):
            for c in range(m):
                if r > 0:
                    dp[r][c] += dp[r - 1][c]
                if c > 0:
                    dp[r][c] += dp[r][c - 1]
        for row in dp:
            print(row)
      `,
      tasks: [
        {
          id: "dp-grid-1",
          q: "`grid`는 문자열 리스트이고 `'.'`은 길, `'#'`은 장애물입니다. 왼쪽 위에서 오른쪽 아래까지 오른쪽이나 아래로만 가는 경로의 수를 돌려주세요.",
          sig: "def solution(grid):",
          tests: [
            ["['...', '.#.', '...']", "2"],
            ["['.#', '..']", "1"],
            ["['#']", "0"],
            ["['....']", "1"],
          ],
          hint: "장애물 칸은 건너뛰어(0으로 두고) 계산합니다. 시작 칸이 장애물이면 0.",
          answer: t`
            def solution(grid):
                n, m = len(grid), len(grid[0])
                dp = [[0] * m for _ in range(n)]
                for r in range(n):
                    for c in range(m):
                        if grid[r][c] == "#":
                            continue
                        if r == 0 and c == 0:
                            dp[r][c] = 1
                            continue
                        if r > 0:
                            dp[r][c] += dp[r - 1][c]
                        if c > 0:
                            dp[r][c] += dp[r][c - 1]
                return dp[n - 1][m - 1]
          `,
        },
        {
          id: "dp-grid-2",
          q: "정수 삼각형 `tri`의 꼭대기에서 바닥까지, 한 줄 내려갈 때마다 바로 아래나 오른쪽 아래로 움직입니다. 지나는 수의 합의 최댓값을 돌려주세요.",
          sig: "def solution(tri):",
          tests: [
            ["[[7], [3, 8], [8, 1, 0], [2, 7, 4, 4], [4, 5, 2, 6, 5]]", "30"],
            ["[[1]]", "1"],
            ["[[1], [2, 3]]", "4"],
          ],
          hint: "아래에서 위로 올라오면 경계 처리가 없습니다: row[i] += max(아래[i], 아래[i + 1])",
          answer: t`
            def solution(tri):
                best = tri[-1][:]
                for row in reversed(tri[:-1]):
                    best = [x + max(best[i], best[i + 1]) for i, x in enumerate(row)]
                return best[0]
          `,
        },
      ],
    },
    {
      id: "dp-seq",
      title: "수열 DP: 증가 부분 수열, 최대 부분합",
      body: t`
        - 최장 증가 부분 수열(LIS): \`dp[i]\` = "i번째에서 끝나는 가장 긴 증가 부분 수열의 길이" = 1 + (앞에서 나보다 작은 j들의 dp[j] 중 최대)
        - 최대 연속 부분합(카데인): \`cur\` = "지금 위치에서 끝나는 최대 합" = \`max(x, cur + x)\`. 앞의 합이 음수면 버리고 새로 시작
      `,
      example: t`
        arr = [10, 20, 10, 30, 20, 50]
        dp = [1] * len(arr)
        for i in range(len(arr)):
            for j in range(i):
                if arr[j] < arr[i]:
                    dp[i] = max(dp[i], dp[j] + 1)
        print(dp, max(dp))
      `,
      tasks: [
        {
          id: "dp-seq-1",
          q: "가장 긴 (순)증가 부분 수열의 길이를 돌려주세요. 부분 수열은 연속하지 않아도 됩니다.",
          sig: "def solution(arr):",
          tests: [
            ["[10, 20, 10, 30, 20, 50]", "4"],
            ["[5, 4, 3]", "1"],
            ["[1]", "1"],
            ["[1, 2, 2, 3]", "3"],
          ],
          hint: "예시를 보지 않고 다시 짜 보세요.",
          answer: t`
            def solution(arr):
                dp = [1] * len(arr)
                for i in range(len(arr)):
                    for j in range(i):
                        if arr[j] < arr[i]:
                            dp[i] = max(dp[i], dp[j] + 1)
                return max(dp)
          `,
        },
        {
          id: "dp-seq-2",
          q: "합이 가장 큰 연속 구간(1개 이상)의 합을 돌려주세요.",
          sig: "def solution(arr):",
          tests: [
            ["[-2, 1, -3, 4, -1, 2, 1, -5, 4]", "6"],
            ["[-3, -1, -2]", "-1"],
            ["[5]", "5"],
          ],
          hint: "cur = best = arr[0]으로 시작해 arr[1:]을 돌며 cur = max(x, cur + x), best = max(best, cur)",
          answer: t`
            def solution(arr):
                cur = best = arr[0]
                for x in arr[1:]:
                    cur = max(x, cur + x)
                    best = max(best, cur)
                return best
          `,
        },
      ],
    },
    {
      id: "knapsack",
      title: "배낭 문제",
      body: t`
        - \`dp[w]\` = "무게 합이 w 이하일 때 얻을 수 있는 최대 가치"
        - 물건마다 \`for w in range(K, 무게 - 1, -1):\`로 **큰 w부터** 갱신: \`dp[w] = max(dp[w], dp[w - 무게] + 가치)\`
        - 작은 w부터 돌리면 같은 물건을 여러 번 담게 됩니다(그게 허용되는 문제라면 오히려 그렇게 합니다).
      `,
      example: t`
        items = [(6, 13), (4, 8), (3, 6), (5, 12)]
        K = 7
        dp = [0] * (K + 1)
        for wt, val in items:
            for w in range(K, wt - 1, -1):
                dp[w] = max(dp[w], dp[w - wt] + val)
        print(dp)   # dp[7] = 14 (무게 4 + 3)
      `,
      tasks: [
        {
          id: "knapsack-1",
          q: "물건 `[무게, 가치]` 리스트와 가방 용량 `k`. 각 물건은 한 번만 담을 수 있습니다. 담을 수 있는 최대 가치를 돌려주세요.",
          sig: "def solution(items, k):",
          tests: [
            ["[[6, 13], [4, 8], [3, 6], [5, 12]], 7", "14"],
            ["[[5, 10]], 4", "0"],
            ["[[1, 1], [1, 2], [1, 3]], 2", "5"],
          ],
          hint: "예시를 보지 않고 다시 짜 보세요. w는 큰 쪽에서 작은 쪽으로.",
          answer: t`
            def solution(items, k):
                dp = [0] * (k + 1)
                for wt, val in items:
                    for w in range(k, wt - 1, -1):
                        dp[w] = max(dp[w], dp[w - wt] + val)
                return dp[k]
          `,
        },
      ],
    },
  ],
};

export const math: Part = {
  id: "math",
  title: "수학과 자주 하는 실수",
  intro: "나머지, 약수, 소수, 진법, 그리고 파이썬이라서 틀리는 것들.",
  drills: [
    {
      id: "divmod",
      title: "나눗셈, 나머지, 올림",
      body: t`
        - \`/\`는 실수, \`//\`는 몫(내림), \`%\`는 나머지, \`divmod(a, b)\`는 \`(몫, 나머지)\`
        - 음수 주의: \`-7 // 2\`는 -4, \`-7 % 2\`는 1 (C, Java와 다릅니다)
        - 올림 나눗셈 \`(a + b - 1) // b\` 또는 \`-(-a // b)\`. \`math.ceil(a / b)\`는 큰 수에서 실수 오차가 날 수 있습니다.
        - \`round(2.5)\`는 2입니다(짝수 쪽으로). 문제의 "반올림"이면 \`int(x + 0.5)\`(양수일 때)
        - 파이썬 정수는 크기 제한이 없습니다. 거듭제곱의 나머지는 \`pow(a, b, m)\`
      `,
      example: t`
        print(7 / 2, 7 // 2, 7 % 2, divmod(7, 2))
        print(-7 // 2, -7 % 2)
        print((10 + 3 - 1) // 3, -(-10 // 3))
        print(round(2.5), round(3.5), int(2.5 + 0.5))
        print(2 ** 100, pow(2, 100, 1_000_000_007))
        h, rest = divmod(3725, 3600)
        m, s = divmod(rest, 60)
        print(f"{h:02d}:{m:02d}:{s:02d}")
      `,
      tasks: [
        {
          id: "divmod-1",
          q: "`n`명이 한 대에 `k`명씩 타는 차에 모두 타려면 차가 몇 대 필요한지 돌려주세요.",
          sig: "def solution(n, k):",
          tests: [
            ["10, 3", "4"],
            ["9, 3", "3"],
            ["0, 5", "0"],
          ],
          hint: "(n + k - 1) // k",
          answer: t`
            def solution(n, k):
                return (n + k - 1) // k
          `,
        },
        {
          id: "divmod-2",
          q: "초 단위 시간 `sec`(하루 미만)을 `'HH:MM:SS'` 문자열로 돌려주세요.",
          sig: "def solution(sec):",
          tests: [
            ["3661", "'01:01:01'"],
            ["0", "'00:00:00'"],
            ["86399", "'23:59:59'"],
          ],
          hint: "divmod 두 번, f'{h:02d}'",
          answer: t`
            def solution(sec):
                h, rest = divmod(sec, 3600)
                m, s = divmod(rest, 60)
                return f"{h:02d}:{m:02d}:{s:02d}"
          `,
        },
      ],
    },
    {
      id: "gcd",
      title: "최대공약수와 최소공배수",
      body: t`
        - \`math.gcd(a, b)\`, \`math.lcm(a, b)\`(3.9+). 최소공배수는 \`a * b // gcd(a, b)\`
        - 유클리드 호제법 직접: \`while b: a, b = b, a % b\` 끝나면 a가 최대공약수
        - 여러 수: \`functools.reduce(math.gcd, arr)\`
      `,
      example: t`
        import math
        from functools import reduce

        print(math.gcd(12, 18), math.lcm(4, 6))
        a, b = 12, 18
        while b:
            a, b = b, a % b
        print(a)
        print(reduce(math.gcd, [12, 18, 30]), reduce(math.lcm, [2, 3, 4]))
      `,
      tasks: [
        {
          id: "gcd-1",
          q: "두 수의 `[최대공약수, 최소공배수]`를 돌려주세요. math.gcd 없이 유클리드 호제법으로 짜 보세요.",
          sig: "def solution(a, b):",
          tests: [
            ["3, 12", "[3, 12]"],
            ["2, 5", "[1, 10]"],
            ["18, 12", "[6, 36]"],
          ],
          hint: "x, y = a, b; while y: x, y = y, x % y",
          answer: t`
            def solution(a, b):
                x, y = a, b
                while y:
                    x, y = y, x % y
                return [x, a * b // x]
          `,
        },
        {
          id: "gcd-2",
          q: "리스트 `arr`에 있는 수들의 최소공배수를 돌려주세요.",
          sig: "def solution(arr):",
          tests: [
            ["[2, 6, 8, 14]", "168"],
            ["[1, 2, 3]", "6"],
            ["[7]", "7"],
          ],
          hint: "앞에서부터 두 개씩 lcm을 구해 누적합니다.",
          answer: t`
            import math

            def solution(arr):
                acc = 1
                for x in arr:
                    acc = acc * x // math.gcd(acc, x)
                return acc
          `,
        },
      ],
    },
    {
      id: "prime",
      title: "소수",
      body: t`
        - 하나만 볼 때: 2부터 √n까지 나눠 봅니다. \`i * i <= n\` 조건이 실수 계산 없이 깔끔합니다. 0과 1은 소수가 아닙니다.
        - 많이 볼 때(에라토스테네스의 체): \`is_p = [True] * (n + 1)\`, 0과 1을 False로, i가 소수면 \`i * i\`부터 i의 배수를 지웁니다.
      `,
      example: t`
        n = 30
        is_p = [True] * (n + 1)
        is_p[0] = is_p[1] = False
        i = 2
        while i * i <= n:
            if is_p[i]:
                for j in range(i * i, n + 1, i):
                    is_p[j] = False
            i += 1
        print([x for x in range(n + 1) if is_p[x]])
      `,
      tasks: [
        {
          id: "prime-1",
          q: "`n` 이하 소수의 개수를 돌려주세요.",
          sig: "def solution(n):",
          tests: [
            ["10", "4"],
            ["5", "3"],
            ["1", "0"],
            ["2", "1"],
            ["100000", "9592"],
          ],
          hint: "n이 크면 하나씩 판별은 느립니다. 체를 쓰세요.",
          answer: t`
            def solution(n):
                if n < 2:
                    return 0
                is_p = [True] * (n + 1)
                is_p[0] = is_p[1] = False
                i = 2
                while i * i <= n:
                    if is_p[i]:
                        for j in range(i * i, n + 1, i):
                            is_p[j] = False
                    i += 1
                return sum(is_p)
          `,
        },
      ],
    },
    {
      id: "base",
      title: "n진법 바꾸기",
      body: t`
        - k진수 문자열 → 10진수: \`int(s, k)\` (k는 36까지)
        - 10진수 → k진수: 0이 될 때까지 \`n, r = divmod(n, k)\`로 나머지를 모아 **뒤집습니다**. n이 0이면 \`"0"\`을 따로 처리
        - 10 이상의 자리는 \`"0123456789ABCDEF"[r]\`
      `,
      example: t`
        digits = "0123456789ABCDEF"
        n, k = 45, 3
        out = []
        while n:
            n, r = divmod(n, k)
            out.append(digits[r])
        print("".join(reversed(out)) or "0")   # 1200
        print(int("1200", 3))                  # 45
      `,
      tasks: [
        {
          id: "base-1",
          q: "10진수 `n`을 `k`진법 문자열로 돌려주세요. `k`는 2~16이고 10 이상인 자리는 `A`~`F`로 씁니다.",
          sig: "def solution(n, k):",
          tests: [
            ["10, 2", "'1010'"],
            ["255, 16", "'FF'"],
            ["0, 3", "'0'"],
            ["45, 3", "'1200'"],
          ],
          hint: "예시를 보지 않고 짜 보세요. 0일 때를 잊지 마세요.",
          answer: t`
            def solution(n, k):
                if n == 0:
                    return "0"
                digits = "0123456789ABCDEF"
                out = []
                while n:
                    n, r = divmod(n, k)
                    out.append(digits[r])
                return "".join(reversed(out))
          `,
        },
      ],
    },
    {
      id: "complexity",
      title: "시간 복잡도 감 잡기",
      body: t`
        파이썬은 1초에 단순 연산을 대략 **1천만~수천만 번** 합니다. 입력 크기 n을 보고 쓸 수 있는 방법을 거꾸로 고릅니다.

        | n의 크기 | 대략 가능한 방법 |
        | --- | --- |
        | 10 이하 | O(n!) 순열 전부 |
        | 20 이하 | O(2ⁿ) 부분집합 전부 |
        | 500 이하 | O(n³) 삼중 for |
        | 5,000 이하 | O(n²) 이중 for |
        | 100만 이하 | O(n log n) 정렬, 이분 탐색, 힙 |
        | 그 이상 | O(n), O(log n) |

        - 겉으로는 한 줄이지만 O(n)인 것: 리스트의 \`in\`, \`index\`, \`count\`, \`remove\`, \`insert(0, x)\`, \`pop(0)\`, 슬라이싱 복사, \`sum(arr[:i])\`
        - 이것들을 반복문 안에 넣으면 O(n²)이 됩니다. 해결: set/dict, deque, 누적합
      `,
      example: t`
        import time

        n = 3000
        arr = list(range(n))
        s = set(arr)

        t0 = time.perf_counter()
        hit = sum(1 for x in range(n) if x in arr)
        t1 = time.perf_counter()
        hit = sum(1 for x in range(n) if x in s)
        t2 = time.perf_counter()
        print(f"list in: {t1 - t0:.4f}초, set in: {t2 - t1:.4f}초")
      `,
      tasks: [],
    },
    {
      id: "pitfalls",
      title: "파이썬이라서 틀리는 것들",
      body: t`
        - \`[[0] * m] * n\`: 행이 공유됩니다 → \`[[0] * m for _ in range(n)]\`
        - \`b = a\`는 복사가 아닙니다 → \`a[:]\`, 2차원은 \`[row[:] for row in a]\`
        - \`arr = arr.sort()\` → arr이 None. \`sorted(arr)\` 또는 \`arr.sort()\`만
        - 반복 중인 리스트에서 \`remove\`하면 원소를 건너뜁니다 → 새 리스트를 만드세요.
        - 함수 안의 함수에서 바깥 변수에 \`+=\`하면 UnboundLocalError → \`nonlocal\`
        - \`0.1 + 0.2 == 0.3\`은 False → 가능하면 정수로 계산
        - \`"10" < "9"\`는 True(사전순) → 숫자는 int로 비교
        - 재귀 한도 1000 → \`sys.setrecursionlimit(10**6)\` 또는 반복문
        - 함수 기본 인자에 리스트(\`def f(acc=[])\`)를 쓰면 호출끼리 공유됩니다 → \`acc=None\`
      `,
      example: t`
        arr = [2, 4, 6, 1]
        for x in arr:
            if x % 2 == 0:
                arr.remove(x)
        print(arr)            # [4, 1] ← 4를 건너뜀
        print(0.1 + 0.2 == 0.3, abs(0.1 + 0.2 - 0.3) < 1e-9)
        print("10" < "9", 10 < 9)

        def add(x, acc=[]):
            acc.append(x)
            return acc
        print(add(1), add(2))   # [1, 2] [1, 2] ← 공유됨
      `,
      tasks: [
        {
          id: "pitfalls-1",
          q: "아래 코드는 짝수를 모두 지우려 하지만 틀린 답을 냅니다. 고쳐 주세요.",
          sig: "def solution(arr):",
          starter: t`
            def solution(arr):
                for x in arr:
                    if x % 2 == 0:
                        arr.remove(x)
                return arr
          `,
          tests: [
            ["[2, 4, 6, 1]", "[1]"],
            ["[1, 2, 2, 3]", "[1, 3]"],
            ["[]", "[]"],
          ],
          hint: "지우지 말고 남길 것만 모은 새 리스트를 돌려주세요.",
          answer: t`
            def solution(arr):
                return [x for x in arr if x % 2 != 0]
          `,
        },
        {
          id: "pitfalls-2",
          q: "아래 코드는 1번 노드에서 갈 수 있는 노드 수를 세려다 에러가 납니다. 실행해서 에러를 본 다음 고쳐 주세요.",
          sig: "def solution(n, edges):",
          starter: t`
            def solution(n, edges):
                graph = [[] for _ in range(n + 1)]
                for a, b in edges:
                    graph[a].append(b)
                    graph[b].append(a)
                visited = [False] * (n + 1)
                count = 0

                def dfs(v):
                    visited[v] = True
                    count += 1
                    for nxt in graph[v]:
                        if not visited[nxt]:
                            dfs(nxt)

                dfs(1)
                return count
          `,
          tests: [
            ["4, [[1, 2], [2, 3]]", "3"],
            ["1, []", "1"],
          ],
          hint: "dfs 안에서 바깥의 count를 바꾸려면 nonlocal count",
          answer: t`
            def solution(n, edges):
                graph = [[] for _ in range(n + 1)]
                for a, b in edges:
                    graph[a].append(b)
                    graph[b].append(a)
                visited = [False] * (n + 1)
                count = 0

                def dfs(v):
                    nonlocal count
                    visited[v] = True
                    count += 1
                    for nxt in graph[v]:
                        if not visited[nxt]:
                            dfs(nxt)

                dfs(1)
                return count
          `,
        },
      ],
    },
  ],
};

export const io: Part = {
  id: "io",
  title: "입력과 출력 (백준식)",
  intro: "프로그래머스는 solution 함수만 쓰지만, 백준이나 일부 시험은 입력을 직접 읽고 print로 답합니다.",
  drills: [
    {
      id: "io-line",
      title: "한 줄 읽기: input().split()",
      body: t`
        - \`input()\`은 한 줄을 문자열로 줍니다(끝의 줄바꿈은 빠짐).
        - 공백으로 나뉜 두 정수: \`a, b = map(int, input().split())\`
        - 한 줄의 정수 여러 개: \`arr = list(map(int, input().split()))\`
        - 아래 예시는 표준 입력으로 \`3 5\`와 \`1 2 3 4\`가 들어온 상태로 실행됩니다.
      `,
      example: t`
        a, b = map(int, input().split())
        arr = list(map(int, input().split()))
        print(a + b, sum(arr))
      `,
      stdin: "3 5\n1 2 3 4\n",
      tasks: [
        {
          id: "io-line-1",
          q: "두 정수 A, B가 한 줄에 주어집니다. `A+B`, `A-B`, `A*B`, `A//B`, `A%B`를 한 줄에 하나씩 출력하세요.",
          io: true,
          tests: [
            ["7 3\n", "10\n4\n21\n2\n1"],
            ["10 5\n", "15\n5\n50\n2\n0"],
          ],
          hint: "a, b = map(int, input().split())",
          answer: t`
            a, b = map(int, input().split())
            print(a + b)
            print(a - b)
            print(a * b)
            print(a // b)
            print(a % b)
          `,
        },
      ],
    },
    {
      id: "io-lines",
      title: "여러 줄과 빠른 입력",
      body: t`
        - 보통 첫 줄에 개수 n, 그다음 n줄이 옵니다: \`n = int(input())\`, \`[int(input()) for _ in range(n)]\`
        - 줄이 많으면(10만 줄) \`input\`이 느립니다. 맨 위에 \`import sys\`와 \`input = sys.stdin.readline\`
        - \`readline\`은 줄 끝의 \`\n\`까지 줍니다. 숫자로 바꾸거나 \`split()\`하면 상관없지만, **문자열로 쓸 때는 \`.strip()\`**
        - 한 번에 다 읽기: \`data = sys.stdin.read().split()\`
      `,
      example: t`
        import sys
        input = sys.stdin.readline

        n = int(input())
        nums = [int(input()) for _ in range(n)]
        word = input()
        print(nums, repr(word), repr(word.strip()))
      `,
      stdin: "3\n5\n-2\n9\nhello\n",
      tasks: [
        {
          id: "io-lines-1",
          q: "첫 줄에 n, 다음 n줄에 정수가 하나씩 주어집니다. 최댓값과 최솟값을 공백으로 구분해 출력하세요.",
          io: true,
          tests: [
            ["3\n5\n-2\n9\n", "9 -2"],
            ["1\n7\n", "7 7"],
          ],
          hint: "print(max(nums), min(nums))",
          answer: t`
            import sys
            input = sys.stdin.readline

            n = int(input())
            nums = [int(input()) for _ in range(n)]
            print(max(nums), min(nums))
          `,
        },
      ],
    },
    {
      id: "io-grid",
      title: "격자 입력",
      body: t`
        - 공백으로 나뉜 숫자 격자: \`grid = [list(map(int, input().split())) for _ in range(n)]\`
        - 붙어 있는 숫자 격자(\`0110\`): \`[list(map(int, input().strip())) for _ in range(n)]\`
        - 글자 격자: \`[list(input().strip()) for _ in range(n)]\`. readline에서 strip을 빼먹으면 \`'\n'\`이 마지막 칸으로 들어갑니다.
      `,
      example: t`
        import sys
        input = sys.stdin.readline

        n, m = map(int, input().split())
        grid = [list(map(int, input().strip())) for _ in range(n)]
        print(grid)
        print([list(input()) for _ in range(1)])   # strip이 없으면 '\n'이 섞임
      `,
      stdin: "2 3\n101\n011\nab\n",
      tasks: [
        {
          id: "io-grid-1",
          q: "첫 줄에 n m, 다음 n줄에 `0`과 `1`로 된 길이 m의 문자열이 주어집니다. 1의 개수를 출력하세요.",
          io: true,
          tests: [
            ["2 3\n101\n011\n", "4"],
            ["1 1\n0\n", "0"],
          ],
          hint: "격자로 읽은 뒤 sum(map(sum, grid)), 또는 줄마다 count('1')",
          answer: t`
            import sys
            input = sys.stdin.readline

            n, m = map(int, input().split())
            grid = [list(map(int, input().strip())) for _ in range(n)]
            print(sum(map(sum, grid)))
          `,
        },
      ],
    },
    {
      id: "io-print",
      title: "출력 모양 맞추기",
      body: t`
        - \`print(a, b)\` 공백으로, \`sep=""\`이면 붙여서, \`end=""\`이면 줄을 바꾸지 않고
        - 리스트를 공백으로 \`print(*arr)\`, 줄마다 \`print("\n".join(map(str, arr)))\` (많을 때 빠름)
        - 소수점 \`f"{x:.2f}"\`, 자릿수 맞춤 \`f"{n:03d}"\`, \`f"{n:>5}"\`
      `,
      example: t`
        arr = [3, 1, 4]
        print(*arr)
        print(*arr, sep=",")
        print("\n".join(map(str, arr)))
        print("a", end="")
        print("b")
        print(f"{2 / 3:.2f}", f"{7:03d}", f"[{'x':>3}]")
      `,
      tasks: [
        {
          id: "io-print-1",
          q: "첫 줄에 n, 둘째 줄에 정수 n개가 주어집니다. 오름차순으로 정렬해 한 줄에 공백으로 출력하고, 다음 줄에 평균을 소수 둘째 자리까지 출력하세요.",
          io: true,
          tests: [
            ["4\n3 1 4 1\n", "1 1 3 4\n2.25"],
            ["1\n5\n", "5\n5.00"],
          ],
          hint: "print(*sorted(arr)), print(f'{sum(arr) / n:.2f}')",
          answer: t`
            import sys
            input = sys.stdin.readline

            n = int(input())
            arr = list(map(int, input().split()))
            print(*sorted(arr))
            print(f"{sum(arr) / n:.2f}")
          `,
        },
      ],
    },
  ],
};
