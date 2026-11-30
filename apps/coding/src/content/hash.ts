import { t, type Part } from "./types";

export const dict: Part = {
  id: "dict",
  title: "딕셔너리",
  week: 1,
  intro: "'이름으로 찾기', '종류별로 모으기', '몇 번 나왔나'는 전부 딕셔너리입니다. 찾기가 O(1)이라 빠릅니다.",
  drills: [
    {
      id: "dict-basic",
      title: "만들고 꺼내기: get, in, items",
      body: t`
        - \`d = {}\`, \`d[k] = v\`. 없는 키를 \`d[k]\`로 읽으면 KeyError → \`d.get(k, 기본값)\`
        - \`k in d\` 키가 있나(빠름), \`for k, v in d.items():\` 키와 값 함께, \`len(d)\`, \`del d[k]\`
        - 두 리스트를 짝지어 만들기 \`dict(zip(keys, values))\`
        - 같은 키에 다시 넣으면 덮어씁니다. 키는 문자열, 숫자, 튜플처럼 바뀌지 않는 값만 됩니다(리스트는 안 됨).
      `,
      example: t`
        score = {"kim": 90, "lee": 85}
        score["park"] = 77
        print(score.get("choi", 0), "lee" in score)
        for name, s in score.items():
            print(name, s)
        print(dict(zip(["a", "b"], [1, 2])))
        score["kim"] = 100      # 덮어쓰기
        print(score)
      `,
      tasks: [
        {
          id: "dict-basic-1",
          q: "이름 리스트 `names`와 점수 리스트 `scores`가 같은 순서로 주어집니다. `query`의 각 이름의 점수를 리스트로 돌려주세요. 없는 이름은 0점입니다.",
          sig: "def solution(names, scores, query):",
          tests: [
            ["['a', 'b'], [90, 80], ['b', 'c', 'a']", "[80, 0, 90]"],
            ["[], [], ['x']", "[0]"],
          ],
          hint: "d = dict(zip(names, scores)) 다음 d.get(q, 0)",
          answer: t`
            def solution(names, scores, query):
                d = dict(zip(names, scores))
                return [d.get(q, 0) for q in query]
          `,
        },
        {
          id: "dict-basic-2",
          q: "`[이름, 번호]` 기록 리스트가 주어집니다. 같은 이름이 여러 번 나오면 마지막 번호가 맞는 번호입니다. 이름순으로 정렬한 `[이름, 번호]` 리스트를 돌려주세요.",
          sig: "def solution(records):",
          tests: [
            ["[['kim', '1'], ['lee', '2'], ['kim', '3']]", "[['kim', '3'], ['lee', '2']]"],
            ["[['b', '9'], ['a', '8']]", "[['a', '8'], ['b', '9']]"],
          ],
          hint: "차례로 d[이름] = 번호 하면 마지막 것만 남습니다. sorted(d.items())는 키 순서로 정렬됩니다.",
          answer: t`
            def solution(records):
                d = {}
                for name, phone in records:
                    d[name] = phone
                return [[k, v] for k, v in sorted(d.items())]
          `,
        },
      ],
    },
    {
      id: "dict-count",
      title: "개수 세기: d[x] = d.get(x, 0) + 1",
      body: t`
        - 세는 손동작은 이 한 줄입니다: \`cnt[x] = cnt.get(x, 0) + 1\`
        - 가장 많은 개수 \`max(cnt.values())\`, 그 개수를 가진 키들 \`[k for k, v in cnt.items() if v == mx]\`
        - 가장 많이 나온 키 하나 \`max(cnt, key=cnt.get)\` (같은 개수면 먼저 센 키)
        - Counter(다음 파트)가 같은 일을 한 줄로 하지만, 직접 짤 줄 알아야 응용이 됩니다.
      `,
      example: t`
        cnt = {}
        for x in [3, 1, 3, 2, 3, 1]:
            cnt[x] = cnt.get(x, 0) + 1
        print(cnt)                       # {3: 3, 1: 2, 2: 1}
        mx = max(cnt.values())
        print(mx, [k for k, v in cnt.items() if v == mx])
        print(max(cnt, key=cnt.get))
      `,
      tasks: [
        {
          id: "dict-count-1",
          q: "문자열 `s`에서 각 글자가 나온 횟수를 dict로 돌려주세요.",
          sig: "def solution(s):",
          tests: [
            ["'banana'", "{'b': 1, 'a': 3, 'n': 2}"],
            ["''", "{}"],
          ],
          hint: "빈 dict에서 시작해 글자마다 get으로 하나씩 올립니다.",
          answer: t`
            def solution(s):
                cnt = {}
                for c in s:
                    cnt[c] = cnt.get(c, 0) + 1
                return cnt
          `,
        },
        {
          id: "dict-count-2",
          q: "문자열 `s`에서 가장 많이 나온 글자를 돌려주세요. 여러 개면 사전순으로 가장 앞 글자입니다.",
          sig: "def solution(s):",
          tests: [
            ["'banana'", "'a'"],
            ["'abab'", "'a'"],
            ["'zzyyx'", "'y'"],
          ],
          hint: "최대 개수 mx를 구하고, 개수가 mx인 글자들 중 min()",
          answer: t`
            def solution(s):
                cnt = {}
                for c in s:
                    cnt[c] = cnt.get(c, 0) + 1
                mx = max(cnt.values())
                return min(c for c, v in cnt.items() if v == mx)
          `,
        },
      ],
    },
    {
      id: "defaultdict",
      title: "종류별로 모으기: defaultdict",
      body: t`
        - \`from collections import defaultdict\`
        - \`defaultdict(int)\`: 없는 키는 0으로 시작 → \`cnt[x] += 1\`
        - \`defaultdict(list)\`: 없는 키는 빈 리스트로 시작 → \`groups[key].append(x)\`
        - 없는 키를 **읽기만 해도** 키가 생깁니다. 있는지 확인은 \`k in d\`로 하세요.
      `,
      example: t`
        from collections import defaultdict

        groups = defaultdict(list)
        for word in ["apple", "bee", "avocado", "cat"]:
            groups[word[0]].append(word)
        print(dict(groups))

        cnt = defaultdict(int)
        for x in "hello":
            cnt[x] += 1
        print(dict(cnt))
        print(cnt["z"], "z" in cnt)   # 0 True ← 읽기만 해도 생김
      `,
      tasks: [
        {
          id: "defaultdict-1",
          q: "단어 리스트를 첫 글자별로 묶은 dict를 돌려주세요. 각 묶음 안은 나온 순서대로입니다.",
          sig: "def solution(words):",
          tests: [
            [
              "['apple', 'bee', 'avocado', 'cat', 'bat']",
              "{'a': ['apple', 'avocado'], 'b': ['bee', 'bat'], 'c': ['cat']}",
            ],
            ["[]", "{}"],
          ],
          hint: "groups = defaultdict(list); groups[w[0]].append(w)",
          answer: t`
            from collections import defaultdict

            def solution(words):
                groups = defaultdict(list)
                for w in words:
                    groups[w[0]].append(w)
                return dict(groups)
          `,
        },
        {
          id: "defaultdict-2",
          q: "애너그램(글자 구성이 같은 단어)끼리 묶어 묶음들의 리스트로 돌려주세요. 묶음 순서와 묶음 안 순서 모두 처음 나온 순서입니다.",
          sig: "def solution(words):",
          tests: [
            [
              "['eat', 'tea', 'tan', 'ate', 'nat', 'bat']",
              "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]",
            ],
            ["['a']", "[['a']]"],
          ],
          hint: "키를 ''.join(sorted(w))로 하면 애너그램끼리 같은 키가 됩니다. dict는 넣은 순서를 기억합니다.",
          answer: t`
            from collections import defaultdict

            def solution(words):
                groups = defaultdict(list)
                for w in words:
                    groups["".join(sorted(w))].append(w)
                return list(groups.values())
          `,
        },
      ],
    },
    {
      id: "dict-tuple",
      title: "좌표와 짝을 키로: 튜플",
      body: t`
        - 리스트는 키가 될 수 없지만 튜플은 됩니다: \`d[(r, c)]\`, \`seen.add((x, y))\`
        - \`[1, 2]\` 같은 리스트를 키로 쓰려면 \`tuple(p)\`로 바꿉니다.
        - "두 값의 짝"을 세거나 "이 좌표에 뭐가 있나"를 기록할 때 격자 대신 dict를 쓰면 좌표가 음수이거나 아주 커도 됩니다.
      `,
      example: t`
        board = {}
        board[(0, 0)] = "start"
        board[(-5, 100)] = "far"
        print(board.get((0, 0)), (3, 3) in board)
        p = [1, 2]
        print(tuple(p) in {(1, 2), (3, 4)})
      `,
      tasks: [
        {
          id: "dict-tuple-1",
          q: "점 리스트 `points`(`[x, y]`들)에서 두 번 이상 나온 점이 몇 종류인지 돌려주세요.",
          sig: "def solution(points):",
          tests: [
            ["[[1, 2], [3, 4], [1, 2], [1, 2], [3, 4], [5, 5]]", "2"],
            ["[[0, 0]]", "0"],
          ],
          hint: "cnt[tuple(p)]를 셉니다.",
          answer: t`
            def solution(points):
                cnt = {}
                for p in points:
                    key = tuple(p)
                    cnt[key] = cnt.get(key, 0) + 1
                return sum(1 for v in cnt.values() if v >= 2)
          `,
        },
      ],
    },
    {
      id: "dict-sort",
      title: "dict를 값으로 정렬하기",
      body: t`
        - dict는 넣은 순서를 기억하지만 정렬되어 있지는 않습니다.
        - 값이 큰 순: \`sorted(d.items(), key=lambda kv: -kv[1])\`
        - 값이 큰 순, 같으면 키 순: \`key=lambda kv: (-kv[1], kv[0])\`
        - 키만 필요하면 \`sorted(d, key=lambda k: (-d[k], k))\`
      `,
      example: t`
        d = {"pop": 350, "rock": 300, "jazz": 350, "edm": 10}
        print(sorted(d.items(), key=lambda kv: (-kv[1], kv[0])))
        print(sorted(d, key=lambda k: (-d[k], k)))
      `,
      tasks: [
        {
          id: "dict-sort-1",
          q: "곡마다 장르 `genres[i]`와 재생 수 `plays[i]`가 있습니다. 장르별 재생 수 합이 큰 장르부터 장르 이름을 리스트로 돌려주세요. 합이 같으면 이름의 사전순입니다.",
          sig: "def solution(genres, plays):",
          tests: [
            ["['pop', 'rock', 'pop', 'jazz'], [100, 300, 250, 50]", "['pop', 'rock', 'jazz']"],
            ["['b', 'a'], [5, 5]", "['a', 'b']"],
          ],
          hint: "zip으로 짝지어 total[g] += p, 그다음 sorted(total, key=lambda g: (-total[g], g))",
          answer: t`
            def solution(genres, plays):
                total = {}
                for g, p in zip(genres, plays):
                    total[g] = total.get(g, 0) + p
                return sorted(total, key=lambda g: (-total[g], g))
          `,
        },
      ],
    },
  ],
};

export const count: Part = {
  id: "count",
  title: "개수 세기와 중복",
  week: 2,
  intro: "Counter와 set이면 '몇 번', '겹치나', '처음 보나'가 한두 줄로 끝납니다.",
  drills: [
    {
      id: "counter",
      title: "Counter",
      body: t`
        - \`from collections import Counter\`, \`c = Counter(arr)\`
        - 없는 키는 0 (KeyError 없음, 키가 생기지도 않음)
        - \`c.most_common(k)\` 많이 나온 k개를 \`(값, 개수)\`로. 개수가 같으면 처음 나온 순서입니다(값 순서가 아님).
        - \`Counter(a) - Counter(b)\` 개수 빼기(0 이하는 사라짐), \`+\` 더하기, \`==\` 구성이 같은지, \`elements()\` 개수만큼 풀어 놓기
      `,
      example: t`
        from collections import Counter

        c = Counter("banana")
        print(c, c["a"], c["z"])
        print(c.most_common(2))
        print(Counter("aab") == Counter("aba"))
        left = Counter(["a", "b", "a", "c"]) - Counter(["a", "c"])
        print(left, sorted(left.elements()))
      `,
      tasks: [
        {
          id: "counter-1",
          q: "두 문자열이 애너그램(글자 구성이 같음)이면 `True`를 돌려주세요.",
          sig: "def solution(a, b):",
          tests: [
            ["'listen', 'silent'", "True"],
            ["'aab', 'abb'", "False"],
            ["'a', 'a'", "True"],
          ],
          hint: "Counter끼리 == 로 비교합니다. sorted(a) == sorted(b)도 됩니다.",
          answer: t`
            from collections import Counter

            def solution(a, b):
                return Counter(a) == Counter(b)
          `,
        },
        {
          id: "counter-2",
          q: "출발한 사람 `participant` 중 도착한 사람 `completion`에 없는 사람들을 이름순 리스트로 돌려주세요. 동명이인이 있을 수 있습니다.",
          sig: "def solution(participant, completion):",
          tests: [
            ["['a', 'b', 'a', 'c'], ['a', 'c']", "['a', 'b']"],
            ["['x'], ['x']", "[]"],
          ],
          hint: "Counter(participant) - Counter(completion)의 elements()를 정렬",
          answer: t`
            from collections import Counter

            def solution(participant, completion):
                return sorted((Counter(participant) - Counter(completion)).elements())
          `,
        },
        {
          id: "counter-3",
          q: "많이 나온 값 `k`개를 많이 나온 순으로 돌려주세요. 개수가 같으면 값이 작은 것이 먼저입니다.",
          sig: "def solution(arr, k):",
          tests: [
            ["[1, 1, 1, 2, 2, 3], 2", "[1, 2]"],
            ["[4, 4, 1, 1, 2], 2", "[1, 4]"],
            ["[5], 1", "[5]"],
          ],
          hint: "most_common은 동점일 때 나온 순서라서 이 문제엔 안 맞습니다. sorted(c, key=lambda x: (-c[x], x))[:k]",
          answer: t`
            from collections import Counter

            def solution(arr, k):
                c = Counter(arr)
                return sorted(c, key=lambda x: (-c[x], x))[:k]
          `,
        },
      ],
    },
    {
      id: "set-basic",
      title: "set: 중복 없애기와 빠른 확인",
      body: t`
        - \`set(arr)\` 중복 제거(순서는 사라짐), \`len(set(arr))\` 서로 다른 값의 수
        - \`x in s\`는 O(1), \`x in list\`는 O(n). 반복문 안에서 \`in\`을 쓴다면 set으로 바꾸세요.
        - \`a & b\` 교집합, \`a | b\` 합집합, \`a - b\` 차집합, \`a ^ b\` 한쪽에만
        - \`s.add(x)\`, \`s.discard(x)\`(없어도 괜찮음), \`s.remove(x)\`(없으면 에러). 빈 set은 \`set()\` (\`{}\`는 dict)
      `,
      example: t`
        a = {1, 2, 3, 4}
        b = set([3, 4, 5, 3])
        print(b, len(b))
        print(a & b, a | b, a - b, a ^ b)
        print(sorted(a | b))
        empty = set()
        empty.add(7)
        print(empty, type({}))
      `,
      tasks: [
        {
          id: "set-basic-1",
          q: "두 리스트에 모두 있는 값을 중복 없이 오름차순 리스트로 돌려주세요.",
          sig: "def solution(a, b):",
          tests: [
            ["[1, 2, 2, 3], [2, 3, 4]", "[2, 3]"],
            ["[1], [2]", "[]"],
          ],
          hint: "sorted(set(a) & set(b))",
          answer: t`
            def solution(a, b):
                return sorted(set(a) & set(b))
          `,
        },
        {
          id: "set-basic-2",
          q: "1부터 `n`까지 중 `arr`에 없는 수를 오름차순 리스트로 돌려주세요.",
          sig: "def solution(n, arr):",
          tests: [
            ["5, [2, 3, 3]", "[1, 4, 5]"],
            ["3, [1, 2, 3]", "[]"],
          ],
          hint: "set(range(1, n + 1)) - set(arr)",
          answer: t`
            def solution(n, arr):
                return sorted(set(range(1, n + 1)) - set(arr))
          `,
        },
      ],
    },
    {
      id: "dedupe",
      title: "순서를 지키며 중복 없애기",
      body: t`
        - \`list(set(arr))\`은 순서가 깨집니다.
        - 처음 나온 순서를 지키려면 \`list(dict.fromkeys(arr))\` (dict는 넣은 순서를 기억)
        - 직접 짜면: \`seen\` set을 두고, 처음 보는 것만 결과에 넣고 \`seen\`에 기록
        - "연속으로 같은 것만" 없앨 때는 결과의 마지막 원소와 비교합니다.
      `,
      example: t`
        arr = [3, 1, 3, 2, 1]
        print(list(set(arr)))             # 순서 보장 없음
        print(list(dict.fromkeys(arr)))   # [3, 1, 2]
        seen = set()
        out = []
        for x in arr:
            if x not in seen:
                seen.add(x)
                out.append(x)
        print(out)
      `,
      tasks: [
        {
          id: "dedupe-1",
          q: "처음 나온 순서를 지키며 중복을 없앤 리스트를 돌려주세요.",
          sig: "def solution(arr):",
          tests: [
            ["[3, 1, 3, 2, 1]", "[3, 1, 2]"],
            ["[]", "[]"],
          ],
          hint: "seen set을 쓰거나 dict.fromkeys",
          answer: t`
            def solution(arr):
                return list(dict.fromkeys(arr))
          `,
        },
        {
          id: "dedupe-2",
          q: "연속으로 같은 값이 이어지면 하나만 남긴 리스트를 돌려주세요. 떨어져서 다시 나온 값은 남깁니다.",
          sig: "def solution(arr):",
          tests: [
            ["[1, 1, 3, 3, 0, 1, 1]", "[1, 3, 0, 1]"],
            ["[4, 4, 4]", "[4]"],
            ["[]", "[]"],
          ],
          hint: "결과가 비었거나 결과의 마지막(out[-1])과 다를 때만 넣습니다.",
          answer: t`
            def solution(arr):
                out = []
                for x in arr:
                    if not out or out[-1] != x:
                        out.append(x)
                return out
          `,
        },
      ],
    },
    {
      id: "seen",
      title: "본 적 있나: 처음 중복, 짝 찾기",
      body: t`
        - 왼쪽부터 보면서 set에 넣으면 "앞에 이미 있었나"를 O(1)에 압니다.
        - 합이 target인 두 수: x를 볼 때 \`target - x\`를 이미 봤는지 확인 → 이중 for(O(n²))를 O(n)으로
        - 위치가 필요하면 set 대신 dict에 \`값: 인덱스\`를 넣습니다.
      `,
      example: t`
        arr = [2, 7, 11, 15]
        target = 18
        where = {}
        for i, x in enumerate(arr):
            if target - x in where:
                print("찾음", where[target - x], i)
            where[x] = i
      `,
      tasks: [
        {
          id: "seen-1",
          q: "왼쪽부터 볼 때 처음으로 '두 번째 등장'하는 값을 돌려주세요. 없으면 -1입니다.",
          sig: "def solution(arr):",
          tests: [
            ["[2, 5, 1, 2, 3, 5, 1]", "2"],
            ["[1, 2, 3]", "-1"],
            ["[5, 1, 1, 5]", "1"],
          ],
          hint: "x가 seen에 있으면 바로 돌려주고, 아니면 seen에 넣습니다.",
          answer: t`
            def solution(arr):
                seen = set()
                for x in arr:
                    if x in seen:
                        return x
                    seen.add(x)
                return -1
          `,
        },
        {
          id: "seen-2",
          q: "서로 다른 위치의 두 원소를 더해 `target`이 될 수 있으면 `True`를 돌려주세요. O(n)으로 해 보세요.",
          sig: "def solution(arr, target):",
          tests: [
            ["[2, 7, 11, 15], 9", "True"],
            ["[3, 3], 6", "True"],
            ["[3], 6", "False"],
            ["[1, 2, 3], 7", "False"],
          ],
          hint: "확인을 먼저 하고 넣어야 자기 자신과 짝지어지지 않습니다.",
          answer: t`
            def solution(arr, target):
                seen = set()
                for x in arr:
                    if target - x in seen:
                        return True
                    seen.add(x)
                return False
          `,
        },
      ],
    },
  ],
};

export const sorting: Part = {
  id: "sort",
  title: "정렬",
  week: 2,
  intro: "정렬 자체보다 '무엇을 기준으로'를 코드로 적는 연습입니다. key와 튜플이면 대부분 끝납니다.",
  drills: [
    {
      id: "sort-basic",
      title: "sorted와 sort",
      body: t`
        - \`sorted(arr)\`는 새 리스트를 돌려주고, \`arr.sort()\`는 제자리에서 바꾸고 **None**을 돌려줍니다. \`arr = arr.sort()\`는 arr을 None으로 만듭니다.
        - 내림차순 \`reverse=True\`. 문자열도 정렬됩니다(사전순, 대문자가 소문자보다 앞).
        - 문자열의 글자 정렬 \`"".join(sorted(s))\`
      `,
      example: t`
        arr = [3, 1, 2]
        print(sorted(arr), arr)
        print(arr.sort(), arr)
        print(sorted(arr, reverse=True))
        print(sorted(["b", "B", "a", "A"]))
        print("".join(sorted("python")))
      `,
      tasks: [
        {
          id: "sort-basic-1",
          q: "`arr`의 `i`번째부터 `j`번째까지(1부터 세고 양 끝 포함) 잘라 정렬했을 때 `k`번째 수를 돌려주세요.",
          sig: "def solution(arr, i, j, k):",
          tests: [
            ["[1, 5, 2, 6, 3, 7, 4], 2, 5, 3", "5"],
            ["[4], 1, 1, 1", "4"],
          ],
          hint: "1부터 세는 i~j는 슬라이스로 arr[i - 1:j], k번째는 [k - 1]",
          answer: t`
            def solution(arr, i, j, k):
                return sorted(arr[i - 1:j])[k - 1]
          `,
        },
        {
          id: "sort-basic-2",
          q: "문자열 `s`의 글자를 큰 것부터 정렬한 문자열을 돌려주세요(대문자는 소문자보다 작은 것으로 칩니다).",
          sig: "def solution(s):",
          tests: [
            ["'Zbcdefg'", "'gfedcbZ'"],
            ["'a'", "'a'"],
          ],
          hint: "sorted(s, reverse=True)를 join",
          answer: t`
            def solution(s):
                return "".join(sorted(s, reverse=True))
          `,
        },
      ],
    },
    {
      id: "sort-key",
      title: "key와 여러 기준",
      body: t`
        - \`key=len\`, \`key=lambda x: x[1]\`: 무엇을 기준으로 비교할지 정합니다.
        - 기준이 여러 개면 **튜플**을 돌려줍니다: \`key=lambda x: (-x[1], x[0])\` → 점수 내림차순, 같으면 이름 오름차순
        - 숫자 기준은 \`-\`를 붙여 내림차순을 만들 수 있지만 문자열은 못 붙입니다. 그럴 땐 보조 기준으로 먼저 정렬하고 주 기준으로 다시 정렬합니다(파이썬 정렬은 같은 값의 순서를 지킵니다).
      `,
      example: t`
        people = [["kim", 90], ["lee", 95], ["park", 90]]
        print(sorted(people, key=lambda p: p[1]))
        print(sorted(people, key=lambda p: (-p[1], p[0])))
        words = ["bb", "a", "ccc", "dd"]
        print(sorted(words, key=len))          # 길이가 같으면 원래 순서 유지
        print(sorted(words, key=lambda w: (len(w), w)))
      `,
      tasks: [
        {
          id: "sort-key-1",
          q: "`[이름, 점수]` 리스트를 점수 내림차순, 점수가 같으면 이름 오름차순으로 정렬한 **이름** 리스트를 돌려주세요.",
          sig: "def solution(people):",
          tests: [
            ["[['kim', 90], ['lee', 95], ['park', 90]]", "['lee', 'kim', 'park']"],
            ["[['b', 1], ['a', 1]]", "['a', 'b']"],
          ],
          hint: "sorted(people, key=lambda p: (-p[1], p[0]))에서 이름만 꺼냅니다.",
          answer: t`
            def solution(people):
                return [name for name, _ in sorted(people, key=lambda p: (-p[1], p[0]))]
          `,
        },
        {
          id: "sort-key-2",
          q: "문자열들을 `n`번째 글자(0부터) 기준으로 정렬하고, 그 글자가 같으면 문자열 전체의 사전순으로 정렬해 돌려주세요.",
          sig: "def solution(strings, n):",
          tests: [
            ["['sun', 'bed', 'car'], 1", "['car', 'bed', 'sun']"],
            ["['abce', 'abcd', 'cdx'], 2", "['abcd', 'abce', 'cdx']"],
          ],
          hint: "key=lambda s: (s[n], s)",
          answer: t`
            def solution(strings, n):
                return sorted(strings, key=lambda s: (s[n], s))
          `,
        },
        {
          id: "sort-key-3",
          q: "점 `[x, y]`들을 원점에서 가까운 순(거리의 제곱으로 비교)으로, 같으면 x가 작은 순, 그것도 같으면 y가 작은 순으로 정렬해 돌려주세요.",
          sig: "def solution(points):",
          tests: [
            ["[[3, 3], [1, 0], [0, -1], [-1, 0]]", "[[-1, 0], [0, -1], [1, 0], [3, 3]]"],
            ["[[2, 2]]", "[[2, 2]]"],
          ],
          hint: "key=lambda p: (p[0] ** 2 + p[1] ** 2, p[0], p[1])",
          answer: t`
            def solution(points):
                return sorted(points, key=lambda p: (p[0] ** 2 + p[1] ** 2, p[0], p[1]))
          `,
        },
      ],
    },
    {
      id: "sort-cmp",
      title: "둘을 비교해야 순서가 정해질 때: cmp_to_key",
      body: t`
        - key 하나로 표현이 안 되고 "a와 b를 붙여 봐야 안다" 같은 경우에는 비교 함수를 씁니다.
        - \`from functools import cmp_to_key\`, \`cmp(a, b)\`가 **음수면 a가 앞**, 양수면 b가 앞, 0이면 같음
        - \`sorted(arr, key=cmp_to_key(cmp))\`
      `,
      example: t`
        from functools import cmp_to_key

        def cmp(a, b):
            # a+b가 더 크면 a를 앞에
            if a + b > b + a:
                return -1
            if a + b < b + a:
                return 1
            return 0

        print(sorted(["3", "30", "34"], key=cmp_to_key(cmp)))   # ['34', '3', '30']
      `,
      tasks: [
        {
          id: "sort-cmp-1",
          q: "정수 리스트의 수를 모두 이어 붙여 만들 수 있는 가장 큰 수를 문자열로 돌려주세요. 모두 0이면 `'0'`입니다.",
          sig: "def solution(numbers):",
          tests: [
            ["[6, 10, 2]", "'6210'"],
            ["[3, 30, 34, 5, 9]", "'9534330'"],
            ["[0, 0]", "'0'"],
          ],
          hint: "문자열로 바꾼 뒤 a + b와 b + a를 비교하는 cmp로 정렬. 마지막에 int로 바꿨다가 다시 str로 하면 '00'이 '0'이 됩니다.",
          answer: t`
            from functools import cmp_to_key

            def solution(numbers):
                strs = list(map(str, numbers))
                strs.sort(key=cmp_to_key(lambda a, b: (b + a > a + b) - (b + a < a + b)))
                return str(int("".join(strs)))
          `,
        },
      ],
    },
    {
      id: "sort-sweep",
      title: "정렬하고 한 번 훑기: 구간",
      body: t`
        - 많은 문제가 "정렬 → 왼쪽부터 한 번 훑기"입니다.
        - 구간 합치기: 시작점으로 정렬한 뒤, 다음 구간의 시작이 지금 구간의 끝 이하이면 끝을 늘리고, 아니면 새 구간을 엽니다.
        - 회의실 배정(겹치지 않게 최대한 많이): **끝나는 시간**으로 정렬하고, 시작이 마지막 끝 이후인 것만 고릅니다.
      `,
      example: t`
        intervals = [[1, 3], [8, 10], [2, 6]]
        intervals.sort()
        merged = [intervals[0][:]]
        for s, e in intervals[1:]:
            if s <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], e)
            else:
                merged.append([s, e])
        print(merged)
      `,
      tasks: [
        {
          id: "sort-sweep-1",
          q: "겹치거나 맞닿는 구간을 합친 구간 리스트를 시작 순으로 돌려주세요.",
          sig: "def solution(intervals):",
          tests: [
            ["[[1, 3], [2, 6], [8, 10], [15, 18]]", "[[1, 6], [8, 10], [15, 18]]"],
            ["[[1, 4], [4, 5]]", "[[1, 5]]"],
            ["[[5, 6], [1, 2]]", "[[1, 2], [5, 6]]"],
            ["[[1, 10], [2, 3]]", "[[1, 10]]"],
          ],
          hint: "예시 코드 그대로입니다. 끝을 늘릴 때 max를 빼먹으면 [[1, 10], [2, 3]]에서 틀립니다.",
          answer: t`
            def solution(intervals):
                intervals = sorted(intervals)
                merged = [intervals[0][:]]
                for s, e in intervals[1:]:
                    if s <= merged[-1][1]:
                        merged[-1][1] = max(merged[-1][1], e)
                    else:
                        merged.append([s, e])
                return merged
          `,
        },
        {
          id: "sort-sweep-2",
          q: "회의 `[시작, 끝]`들 중 겹치지 않게 열 수 있는 최대 개수를 돌려주세요. 한 회의가 끝나는 시각에 다음 회의를 시작할 수 있습니다.",
          sig: "def solution(meetings):",
          tests: [
            ["[[1, 4], [3, 5], [0, 6], [5, 7], [3, 8], [5, 9], [6, 10], [8, 11], [8, 12], [2, 13], [12, 14]]", "4"],
            ["[[1, 1], [1, 1]]", "2"],
            ["[[1, 2]]", "1"],
          ],
          hint: "key=lambda m: (m[1], m[0])로 정렬, last_end = 0(또는 -1)부터 시작해 s >= last_end면 고릅니다.",
          answer: t`
            def solution(meetings):
                cnt = 0
                last_end = -1
                for s, e in sorted(meetings, key=lambda m: (m[1], m[0])):
                    if s >= last_end:
                        cnt += 1
                        last_end = e
                return cnt
          `,
        },
      ],
    },
  ],
};
