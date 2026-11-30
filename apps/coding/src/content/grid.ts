import { t, type Part } from "./types";

export const grid: Part = {
  id: "grid",
  title: "2차원 배열",
  week: 1,
  intro: "격자 문제는 만들기, 훑기, 돌리기, 이웃 보기 네 동작의 조합입니다. 하나씩 손에 붙입니다.",
  drills: [
    {
      id: "grid-init",
      title: "n×m 격자 만들기와 [[0]*m]*n 함정",
      body: t`
        - 정답 모양: \`grid = [[0] * m for _ in range(n)]\` (n행 m열)
        - \`[[0] * m] * n\`은 **같은 행 하나를 n번 가리킵니다.** 한 칸을 고치면 모든 행이 같이 바뀝니다.
        - \`grid[r][c]\`: r은 행(위에서 몇 번째 줄), c는 열(왼쪽에서 몇 번째 칸). 행 수 \`len(grid)\`, 열 수 \`len(grid[0])\`
        - 한 줄로 펴기 \`[x for row in grid for x in row]\`, 다시 m개씩 접기 \`[flat[i:i + m] for i in range(0, len(flat), m)]\`
      `,
      example: t`
        n, m = 3, 4
        good = [[0] * m for _ in range(n)]
        bad = [[0] * m] * n
        good[0][0] = 1
        bad[0][0] = 1
        print(good)   # 첫 행만 바뀜
        print(bad)    # 모든 행이 바뀜!
        print(len(good), len(good[0]))   # 3 4

        flat = [x for row in good for x in row]
        print(flat)
        print([flat[i:i + m] for i in range(0, len(flat), m)])
      `,
      tasks: [
        {
          id: "grid-init-1",
          q: "`n`행 `m`열 격자에 왼쪽 위부터 오른쪽으로, 줄이 끝나면 다음 줄로 넘어가며 1, 2, 3, …을 채운 격자를 돌려주세요.",
          sig: "def solution(n, m):",
          tests: [
            ["2, 3", "[[1, 2, 3], [4, 5, 6]]"],
            ["1, 1", "[[1]]"],
            ["3, 1", "[[1], [2], [3]]"],
          ],
          hint: "r행 c열에 들어갈 수는 r * m + c + 1. 빈 격자를 만든 뒤 이중 for로 채워도 됩니다.",
          answer: t`
            def solution(n, m):
                grid = [[0] * m for _ in range(n)]
                for r in range(n):
                    for c in range(m):
                        grid[r][c] = r * m + c + 1
                return grid
          `,
        },
        {
          id: "grid-init-2",
          q: "격자 `grid`의 모든 값을 정렬한 뒤, 원래와 같은 모양(행 수, 열 수)으로 왼쪽 위부터 다시 채운 격자를 돌려주세요.",
          sig: "def solution(grid):",
          tests: [
            ["[[3, 1], [4, 2]]", "[[1, 2], [3, 4]]"],
            ["[[5, 4, 3], [2, 1, 0]]", "[[0, 1, 2], [3, 4, 5]]"],
            ["[[1]]", "[[1]]"],
          ],
          hint: "펴기 → sorted → m개씩 접기. m = len(grid[0])",
          answer: t`
            def solution(grid):
                m = len(grid[0])
                flat = sorted(x for row in grid for x in row)
                return [flat[i:i + m] for i in range(0, len(flat), m)]
          `,
        },
      ],
    },
    {
      id: "grid-loop",
      title: "격자 훑기: 행 합, 열 합, 최댓값 위치",
      body: t`
        - 모든 칸: \`for r in range(n):\` 안에 \`for c in range(m):\`. 바깥이 행, 안쪽이 열입니다.
        - 행 합 \`[sum(row) for row in grid]\`, 전체 합 \`sum(map(sum, grid))\`
        - 열 합은 행을 고정하지 말고 열을 고정합니다: \`[sum(grid[r][c] for r in range(n)) for c in range(m)]\`
        - 열을 행처럼 다루고 싶으면 \`zip(*grid)\`가 열들을 하나씩 줍니다.
      `,
      example: t`
        grid = [
            [1, 2, 3],
            [4, 5, 6],
        ]
        n, m = len(grid), len(grid[0])
        print([sum(row) for row in grid])                             # [6, 15]
        print([sum(grid[r][c] for r in range(n)) for c in range(m)])  # [5, 7, 9]
        print([sum(col) for col in zip(*grid)])                       # 같은 결과
        print(sum(map(sum, grid)))                                    # 21
      `,
      tasks: [
        {
          id: "grid-loop-1",
          q: "격자 `grid`의 열마다 합을 구해 왼쪽 열부터 리스트로 돌려주세요.",
          sig: "def solution(grid):",
          tests: [
            ["[[1, 2, 3], [4, 5, 6]]", "[5, 7, 9]"],
            ["[[7]]", "[7]"],
            ["[[1], [2], [3]]", "[6]"],
          ],
          hint: "바깥 반복을 열(c), 안쪽을 행(r)으로.",
          answer: t`
            def solution(grid):
                n, m = len(grid), len(grid[0])
                return [sum(grid[r][c] for r in range(n)) for c in range(m)]
          `,
        },
        {
          id: "grid-loop-2",
          q: "격자에서 가장 큰 값의 위치 `[행, 열]`을 돌려주세요. 여러 개면 행이 작은 것, 행도 같으면 열이 작은 것입니다.",
          sig: "def solution(grid):",
          tests: [
            ["[[1, 9], [9, 3]]", "[0, 1]"],
            ["[[0, 0], [0, 5]]", "[1, 1]"],
            ["[[-3, -1]]", "[0, 1]"],
          ],
          hint: "지금까지의 최댓값과 위치를 들고 다니며 '더 클 때만' 바꾸면 먼저 나온 것이 남습니다. 처음 값은 grid[0][0]으로.",
          answer: t`
            def solution(grid):
                best = grid[0][0]
                pos = [0, 0]
                for r in range(len(grid)):
                    for c in range(len(grid[0])):
                        if grid[r][c] > best:
                            best = grid[r][c]
                            pos = [r, c]
                return pos
          `,
        },
      ],
    },
    {
      id: "grid-zip",
      title: "뒤집기, 전치, 90도 회전",
      body: t`
        - 위아래 뒤집기 \`grid[::-1]\`, 좌우 뒤집기 \`[row[::-1] for row in grid]\`
        - 전치(행과 열 바꾸기) \`[list(row) for row in zip(*grid)]\`. \`zip\`은 튜플을 주므로 \`list\`로 감쌉니다.
        - 시계 방향 90도 \`[list(row) for row in zip(*grid[::-1])]\` (위아래 뒤집고 전치)
        - 반시계 방향 90도 \`[list(row) for row in zip(*grid)][::-1]\` (전치하고 위아래 뒤집기)
        - n×m을 돌리면 m×n이 됩니다. 직접 짤 때는 \`new[c][n - 1 - r] = grid[r][c]\` (시계 방향)
      `,
      example: t`
        grid = [
            [1, 2, 3],
            [4, 5, 6],
        ]
        print(grid[::-1])
        print([row[::-1] for row in grid])
        print([list(row) for row in zip(*grid)])          # [[1, 4], [2, 5], [3, 6]]
        print([list(row) for row in zip(*grid[::-1])])    # 시계 [[4, 1], [5, 2], [6, 3]]
        print([list(row) for row in zip(*grid)][::-1])    # 반시계 [[3, 6], [2, 5], [1, 4]]
      `,
      tasks: [
        {
          id: "grid-zip-1",
          q: "격자 `grid`를 전치(행과 열을 바꾼)한 격자를 돌려주세요.",
          sig: "def solution(grid):",
          tests: [
            ["[[1, 2, 3], [4, 5, 6]]", "[[1, 4], [2, 5], [3, 6]]"],
            ["[[1]]", "[[1]]"],
          ],
          hint: "zip(*grid). 직접 짜면 new[c][r] = grid[r][c]",
          answer: t`
            def solution(grid):
                return [list(row) for row in zip(*grid)]
          `,
        },
        {
          id: "grid-zip-2",
          q: "격자 `grid`를 시계 방향으로 90도씩 `k`번 돌린 격자를 돌려주세요. `k`는 0 이상입니다.",
          sig: "def solution(grid, k):",
          tests: [
            ["[[1, 2], [3, 4]], 1", "[[3, 1], [4, 2]]"],
            ["[[1, 2], [3, 4]], 2", "[[4, 3], [2, 1]]"],
            ["[[1, 2, 3]], 1", "[[1], [2], [3]]"],
            ["[[1, 2], [3, 4]], 4", "[[1, 2], [3, 4]]"],
            ["[[1, 2], [3, 4]], 0", "[[1, 2], [3, 4]]"],
          ],
          hint: "4번 돌리면 제자리이니 k % 4번만 돌립니다.",
          answer: t`
            def solution(grid, k):
                for _ in range(k % 4):
                    grid = [list(row) for row in zip(*grid[::-1])]
                return grid
          `,
        },
      ],
    },
    {
      id: "grid-dir",
      title: "상하좌우 이웃: dr, dc와 범위 검사",
      body: t`
        - 방향을 두 리스트로: \`dr = [-1, 1, 0, 0]\`, \`dc = [0, 0, -1, 1]\` (위, 아래, 왼쪽, 오른쪽)
        - 이웃 칸 \`nr, nc = r + dr[k], c + dc[k]\`를 만든 다음, **범위 검사** \`0 <= nr < n and 0 <= nc < m\`를 먼저 합니다.
        - 파이썬에서 \`grid[-1]\`은 에러가 아니라 마지막 줄입니다. 범위 검사를 빼먹으면 에러 없이 조용히 틀립니다.
        - 8방향은 \`for dr in (-1, 0, 1):\` 안에 \`for dc in (-1, 0, 1):\`, 단 \`(0, 0)\`은 건너뜁니다.
      `,
      example: t`
        grid = [
            [1, 0, 1],
            [0, 1, 0],
            [1, 1, 1],
        ]
        n, m = len(grid), len(grid[0])
        dr = [-1, 1, 0, 0]
        dc = [0, 0, -1, 1]
        r, c = 0, 0
        for k in range(4):
            nr, nc = r + dr[k], c + dc[k]
            if 0 <= nr < n and 0 <= nc < m:
                print((nr, nc), grid[nr][nc])
        print(grid[-1][0])   # 범위 검사 없이 -1을 쓰면 마지막 줄을 읽어 버립니다
      `,
      tasks: [
        {
          id: "grid-dir-1",
          q: "각 칸마다 상하좌우 이웃 중 값이 1인 칸의 수를 적은, 같은 크기의 격자를 돌려주세요.",
          sig: "def solution(grid):",
          tests: [
            ["[[1, 0], [1, 1]]", "[[1, 2], [2, 1]]"],
            ["[[0]]", "[[0]]"],
            ["[[1, 1, 1]]", "[[1, 2, 1]]"],
          ],
          hint: "새 격자 res = [[0] * m for _ in range(n)]를 만들고, 칸마다 4방향을 범위 검사하며 셉니다.",
          answer: t`
            def solution(grid):
                n, m = len(grid), len(grid[0])
                dr = [-1, 1, 0, 0]
                dc = [0, 0, -1, 1]
                res = [[0] * m for _ in range(n)]
                for r in range(n):
                    for c in range(m):
                        for k in range(4):
                            nr, nc = r + dr[k], c + dc[k]
                            if 0 <= nr < n and 0 <= nc < m and grid[nr][nc] == 1:
                                res[r][c] += 1
                return res
          `,
        },
        {
          id: "grid-dir-2",
          q: "지뢰찾기 판 만들기: `board`는 문자열 리스트이고 `'*'`가 지뢰입니다. 지뢰가 아닌 칸에는 8방향 이웃 지뢰 수를 숫자 글자로, 지뢰 칸은 `'*'` 그대로 적은 문자열 리스트를 돌려주세요.",
          sig: "def solution(board):",
          tests: [
            ["['*..', '...', '..*']", "['*10', '121', '01*']"],
            ["['.']", "['0']"],
            ["['**', '**']", "['**', '**']"],
          ],
          hint: "문자열은 못 고치니 줄마다 글자 리스트를 만들어 ''.join. 8방향은 -1, 0, 1 이중 for에서 (0, 0) 제외.",
          answer: t`
            def solution(board):
                n, m = len(board), len(board[0])
                res = []
                for r in range(n):
                    row = []
                    for c in range(m):
                        if board[r][c] == "*":
                            row.append("*")
                            continue
                        cnt = 0
                        for dr in (-1, 0, 1):
                            for dc in (-1, 0, 1):
                                if dr == 0 and dc == 0:
                                    continue
                                nr, nc = r + dr, c + dc
                                if 0 <= nr < n and 0 <= nc < m and board[nr][nc] == "*":
                                    cnt += 1
                        row.append(str(cnt))
                    res.append("".join(row))
                return res
          `,
        },
      ],
    },
    {
      id: "grid-copy",
      title: "격자 복사: 동시에 바뀌어야 할 때",
      body: t`
        - \`b = a\`는 복사가 아니라 같은 리스트에 이름을 하나 더 붙인 것입니다.
        - \`a[:]\`, \`a.copy()\`, \`list(a)\`는 **한 겹만** 복사합니다. 2차원이면 행은 여전히 공유됩니다.
        - 2차원 복사는 \`[row[:] for row in grid]\` 또는 \`copy.deepcopy(grid)\`
        - "모든 칸이 동시에 바뀐다"는 규칙은 원본을 읽으면서 **새 격자에** 써야 합니다. 원본을 바로 고치면 이번 단계에 바뀐 칸이 다음 칸 계산에 섞입니다.
      `,
      example: t`
        a = [[1, 2], [3, 4]]
        shallow = a[:]
        deep = [row[:] for row in a]
        a[0][0] = 99
        print(shallow)   # [[99, 2], [3, 4]] 같이 바뀜
        print(deep)      # [[1, 2], [3, 4]]
      `,
      tasks: [
        {
          id: "grid-copy-1",
          q: "한 단계 퍼뜨리기: 값이 1인 칸의 상하좌우 칸을 모두 1로 바꾼 새 격자를 돌려주세요. 이번 단계에 새로 1이 된 칸은 이번 단계에는 퍼뜨리지 않습니다.",
          sig: "def solution(grid):",
          tests: [
            ["[[0, 0, 0], [0, 1, 0], [0, 0, 0]]", "[[0, 1, 0], [1, 1, 1], [0, 1, 0]]"],
            ["[[1, 0, 0]]", "[[1, 1, 0]]"],
            ["[[0]]", "[[0]]"],
          ],
          hint: "원본 grid에서 1인지 확인하고, 복사본 new에 1을 씁니다.",
          answer: t`
            def solution(grid):
                n, m = len(grid), len(grid[0])
                new = [row[:] for row in grid]
                for r in range(n):
                    for c in range(m):
                        if grid[r][c] != 1:
                            continue
                        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                            nr, nc = r + dr, c + dc
                            if 0 <= nr < n and 0 <= nc < m:
                                new[nr][nc] = 1
                return new
          `,
        },
      ],
    },
  ],
};

export const sim: Part = {
  id: "sim",
  title: "시뮬레이션",
  week: 4,
  intro: "문제에 적힌 대로 움직이는 코드입니다. 코드 전에 '한 번에 무엇이 어떤 순서로 바뀌는지'를 종이에 적고 시작하세요.",
  drills: [
    {
      id: "sim-move",
      title: "명령대로 움직이기",
      body: t`
        - 명령 글자를 방향으로 바꾸는 dict: \`move = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}\`
        - 다음 위치를 **먼저 계산**하고, 벽이나 범위를 검사해서 통과할 때만 옮깁니다.
        - 좌표계를 먼저 확인하세요. 행·열(r, c)은 아래로 갈수록 r이 커지고, x·y 좌표는 보통 위로 갈수록 y가 커집니다.
      `,
      example: t`
        move = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}
        n = 3
        r, c = 0, 0
        for cmd in "RRRDDU":
            dr, dc = move[cmd]
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n:
                r, c = nr, nc
            print(cmd, (r, c))
      `,
      tasks: [
        {
          id: "sim-move-1",
          q: "`n`×`n` 격자의 (1, 1)에서 시작합니다(행, 열 모두 1부터). 명령 문자열 `cmds`의 `U` `D` `L` `R`대로 한 칸씩 움직이되, 격자 밖으로 나가는 명령은 무시합니다. 마지막 위치 `[행, 열]`을 돌려주세요.",
          sig: "def solution(n, cmds):",
          tests: [
            ["5, 'RRRUDD'", "[3, 4]"],
            ["1, 'UDLR'", "[1, 1]"],
            ["3, 'DDDRRR'", "[3, 3]"],
          ],
          hint: "범위 검사는 1 <= nr <= n.",
          answer: t`
            def solution(n, cmds):
                move = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}
                r, c = 1, 1
                for cmd in cmds:
                    dr, dc = move[cmd]
                    nr, nc = r + dr, c + dc
                    if 1 <= nr <= n and 1 <= nc <= n:
                        r, c = nr, nc
                return [r, c]
          `,
        },
        {
          id: "sim-move-2",
          q: "(0, 0)에서 출발해 `cmds`의 `U` `D` `L` `R`대로 움직입니다(U는 y+1, R은 x+1, 경계 없음). 이미 밟았던 칸을 처음으로 다시 밟은 위치 `[x, y]`를 돌려주세요. 그런 적이 없으면 `[]`입니다. 출발점도 밟은 칸입니다.",
          sig: "def solution(cmds):",
          tests: [
            ["'RRULD'", "[1, 0]"],
            ["'RRR'", "[]"],
            ["'RL'", "[0, 0]"],
          ],
          hint: "밟은 칸을 튜플 (x, y)로 set에 넣어 두고, 옮길 때마다 in으로 확인합니다.",
          answer: t`
            def solution(cmds):
                move = {"U": (0, 1), "D": (0, -1), "L": (-1, 0), "R": (1, 0)}
                x, y = 0, 0
                seen = {(x, y)}
                for cmd in cmds:
                    dx, dy = move[cmd]
                    x, y = x + dx, y + dy
                    if (x, y) in seen:
                        return [x, y]
                    seen.add((x, y))
                return []
          `,
        },
      ],
    },
    {
      id: "sim-turn",
      title: "방향 돌리기와 달팽이",
      body: t`
        - 방향을 **시계 순서**로 놓습니다: 0 위, 1 오른쪽, 2 아래, 3 왼쪽 → \`dr = [-1, 0, 1, 0]\`, \`dc = [0, 1, 0, -1]\`
        - 오른쪽으로 돌기 \`d = (d + 1) % 4\`, 왼쪽으로 돌기 \`d = (d + 3) % 4\`(파이썬은 \`(d - 1) % 4\`도 됩니다), 뒤로 \`(d + 2) % 4\`
        - 달팽이(나선)는 "앞으로 가 보고, 범위 밖이거나 이미 채운 칸이면 오른쪽으로 돌기"를 반복합니다.
      `,
      example: t`
        dr = [-1, 0, 1, 0]
        dc = [0, 1, 0, -1]
        names = ["위", "오른쪽", "아래", "왼쪽"]
        d = 0
        for turn in "RRLLL":
            d = (d + 1) % 4 if turn == "R" else (d - 1) % 4
            print(turn, names[d], (dr[d], dc[d]))
      `,
      tasks: [
        {
          id: "sim-turn-1",
          q: "로봇이 (0, 0)에서 위(y+1 방향)를 보고 있습니다. `G`는 보는 방향으로 한 칸 전진, `L`은 왼쪽으로 90도, `R`은 오른쪽으로 90도 돕니다. 명령 `cmds`를 마친 위치 `[x, y]`를 돌려주세요.",
          sig: "def solution(cmds):",
          tests: [
            ["'GGLLGG'", "[0, 0]"],
            ["'GRG'", "[1, 1]"],
            ["'LG'", "[-1, 0]"],
          ],
          hint: "x, y 좌표에서 시계 순서(위, 오른쪽, 아래, 왼쪽)는 dx = [0, 1, 0, -1], dy = [1, 0, -1, 0]",
          answer: t`
            def solution(cmds):
                dx = [0, 1, 0, -1]
                dy = [1, 0, -1, 0]
                x = y = d = 0
                for cmd in cmds:
                    if cmd == "G":
                        x, y = x + dx[d], y + dy[d]
                    elif cmd == "R":
                        d = (d + 1) % 4
                    else:
                        d = (d + 3) % 4
                return [x, y]
          `,
        },
        {
          id: "sim-turn-2",
          q: "`n`×`n` 격자에 왼쪽 위에서 시작해 오른쪽으로, 시계 방향 나선으로 1부터 `n*n`까지 채운 격자를 돌려주세요.",
          sig: "def solution(n):",
          tests: [
            ["3", "[[1, 2, 3], [8, 9, 4], [7, 6, 5]]"],
            ["1", "[[1]]"],
            ["4", "[[1, 2, 3, 4], [12, 13, 14, 5], [11, 16, 15, 6], [10, 9, 8, 7]]"],
          ],
          hint: "0으로 채운 격자에서 방향 d = 1(오른쪽)로 시작. 다음 칸이 밖이거나 0이 아니면 d = (d + 1) % 4로 돌고 나서 옮깁니다.",
          answer: t`
            def solution(n):
                dr = [-1, 0, 1, 0]
                dc = [0, 1, 0, -1]
                grid = [[0] * n for _ in range(n)]
                r, c, d = 0, 0, 1
                for num in range(1, n * n + 1):
                    grid[r][c] = num
                    nr, nc = r + dr[d], c + dc[d]
                    if not (0 <= nr < n and 0 <= nc < n) or grid[nr][nc] != 0:
                        d = (d + 1) % 4
                        nr, nc = r + dr[d], c + dc[d]
                    r, c = nr, nc
                return grid
          `,
        },
      ],
    },
    {
      id: "sim-gravity",
      title: "블록 떨어뜨리기",
      body: t`
        - 떨어뜨리기는 **열 하나씩** 처리합니다. 그 열에서 빈칸이 아닌 것만 위에서부터 모으고, 아래에 붙인 다음 위를 빈칸으로 채웁니다.
        - 열을 리스트처럼 다루기 번거로우면 전치(\`zip(*grid)\`)해서 행으로 처리한 뒤 다시 전치합니다.
        - 터뜨리기 → 떨어뜨리기 → 다시 확인을 "더 이상 안 바뀔 때까지" 반복하는 문제가 많습니다(\`while True\`와 \`break\`).
      `,
      example: t`
        col = [".", "A", ".", "B", "."]
        blocks = [x for x in col if x != "."]
        fallen = ["."] * (len(col) - len(blocks)) + blocks
        print(fallen)   # ['.', '.', '.', 'A', 'B']
      `,
      tasks: [
        {
          id: "sim-gravity-1",
          q: "`board`는 문자열 리스트이고 `'.'`은 빈칸, 나머지 글자는 블록입니다. 모든 블록이 아래로 떨어진 뒤의 판을 문자열 리스트로 돌려주세요.",
          sig: "def solution(board):",
          tests: [
            ["['A.B', '.C.', '...']", "['...', '...', 'ACB']"],
            ["['AB', 'C.']", "['A.', 'CB']"],
            ["['.']", "['.']"],
          ],
          hint: "열 c마다 [board[r][c] for r in range(n)]에서 블록만 모아 아래로 붙이고, 결과 격자에 다시 적습니다.",
          answer: t`
            def solution(board):
                n, m = len(board), len(board[0])
                res = [["."] * m for _ in range(n)]
                for c in range(m):
                    blocks = [board[r][c] for r in range(n) if board[r][c] != "."]
                    col = ["."] * (n - len(blocks)) + blocks
                    for r in range(n):
                        res[r][c] = col[r]
                return ["".join(row) for row in res]
          `,
        },
      ],
    },
  ],
};
