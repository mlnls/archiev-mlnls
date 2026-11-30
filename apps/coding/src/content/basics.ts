import { t, type Part } from "./types";

export const list: Part = {
  id: "list",
  title: "리스트 기본",
  week: 1,
  intro: "거의 모든 문제의 재료입니다. 꺼내고, 자르고, 만들고, 훑는 손동작을 먼저 익힙니다.",
  drills: [
    {
      id: "list-index",
      title: "인덱스와 슬라이싱",
      body: t`
        - \`arr[0]\` 처음, \`arr[-1]\` 마지막, \`arr[-2]\` 뒤에서 두 번째
        - \`arr[a:b]\`는 a부터 **b 바로 앞까지**. \`arr[:k]\` 앞 k개, \`arr[k:]\` k번부터 끝까지
        - \`arr[::-1]\` 뒤집기, \`arr[::2]\` 하나씩 건너뛰기
        - 슬라이싱은 새 리스트를 만들고, 범위를 넘어도 에러가 나지 않습니다. 문자열도 똑같이 됩니다.
      `,
      example: t`
        arr = [10, 20, 30, 40, 50]
        print(arr[0], arr[-1])    # 10 50
        print(arr[1:3])           # [20, 30]
        print(arr[:2], arr[3:])   # [10, 20] [40, 50]
        print(arr[::-1])          # [50, 40, 30, 20, 10]
        print(arr[::2])           # [10, 30, 50]
        print(arr[3:100])         # 넘어가도 괜찮음 [40, 50]
        print("hello"[::-1])      # olleh
      `,
      tasks: [
        {
          id: "list-index-1",
          q: "리스트 `arr`의 `i`번째부터 `j`번째까지(0부터 세고, 양 끝 포함)를 뒤집은 리스트를 돌려주세요.",
          sig: "def solution(arr, i, j):",
          tests: [
            ["[1, 2, 3, 4, 5], 1, 3", "[4, 3, 2]"],
            ["[7], 0, 0", "[7]"],
            ["[5, 6, 7, 8], 0, 3", "[8, 7, 6, 5]"],
          ],
          hint: "j까지 포함하려면 슬라이스 끝은 j + 1입니다. 자른 뒤 [::-1].",
          answer: t`
            def solution(arr, i, j):
                return arr[i:j + 1][::-1]
          `,
        },
        {
          id: "list-index-2",
          q: "문자열 `s`가 앞에서 읽으나 뒤에서 읽으나 같으면(회문) `True`, 아니면 `False`를 돌려주세요.",
          sig: "def solution(s):",
          tests: [
            ["'level'", "True"],
            ["'abca'", "False"],
            ["'a'", "True"],
          ],
          hint: "뒤집은 것과 같은지 비교하면 끝입니다.",
          answer: t`
            def solution(s):
                return s == s[::-1]
          `,
        },
      ],
    },
    {
      id: "list-comp",
      title: "리스트 만들기와 컴프리헨션",
      body: t`
        - \`[식 for x in 반복 if 조건]\`: 걸러서 바꾼 새 리스트를 한 줄로 만듭니다.
        - \`list(range(1, n + 1))\` 1부터 n까지, \`[0] * n\` 0이 n개
        - \`list(map(int, strs))\` 문자열 리스트를 정수 리스트로
        - 조건에 따라 값을 고를 때는 \`[a if 조건 else b for x in arr]\` (if가 앞으로 옵니다)
      `,
      example: t`
        nums = list(range(1, 11))
        evens = [x for x in nums if x % 2 == 0]
        squares = [x * x for x in evens]
        print(evens, squares)
        print([0] * 5)
        print(list(map(int, ["3", "1", "2"])))
        print(["짝" if x % 2 == 0 else "홀" for x in [1, 2, 3]])
      `,
      tasks: [
        {
          id: "list-comp-1",
          q: "`arr`에서 3의 배수만 골라 각각 제곱한 리스트를 돌려주세요.",
          sig: "def solution(arr):",
          tests: [
            ["[1, 3, 6, 7, 9]", "[9, 36, 81]"],
            ["[]", "[]"],
            ["[2, 4]", "[]"],
          ],
          hint: "[x * x for x in arr if 조건]",
          answer: t`
            def solution(arr):
                return [x * x for x in arr if x % 3 == 0]
          `,
        },
        {
          id: "list-comp-2",
          q: "`n`의 약수를 오름차순 리스트로 돌려주세요.",
          sig: "def solution(n):",
          tests: [
            ["12", "[1, 2, 3, 4, 6, 12]"],
            ["1", "[1]"],
            ["7", "[1, 7]"],
          ],
          hint: "1부터 n까지(range(1, n + 1)) 중 n % i == 0 인 i만.",
          answer: t`
            def solution(n):
                return [i for i in range(1, n + 1) if n % i == 0]
          `,
        },
      ],
    },
    {
      id: "list-ops",
      title: "넣고 빼기",
      body: t`
        - \`append(x)\` 뒤에 하나, \`extend(other)\` 또는 \`+\` 여러 개 이어 붙이기
        - \`pop()\` 마지막을 빼서 돌려줌, \`pop(i)\` i번째를 빼서 돌려줌
        - \`insert(i, x)\` i번 자리에 끼워 넣기, \`remove(x)\` 처음 나오는 x 하나 지우기
        - \`x in arr\`, \`arr.index(x)\`, \`arr.count(x)\`: 처음부터 끝까지 훑어서 느립니다(O(n)).
        - 맨 앞에서 넣고 빼는 \`insert(0, x)\`, \`pop(0)\`도 느립니다. 자주 한다면 deque를 씁니다(스택·큐 파트).
      `,
      example: t`
        arr = [1, 2]
        arr.append(3)
        arr.extend([4, 5])
        arr.insert(0, 0)
        print(arr)            # [0, 1, 2, 3, 4, 5]
        last = arr.pop()
        first = arr.pop(0)
        print(last, first, arr)
        arr.remove(3)
        print(arr, 2 in arr, arr.index(4), arr.count(2))
      `,
      tasks: [
        {
          id: "list-ops-1",
          q: "명령 리스트 `cmds`를 차례로 처리한 뒤의 리스트를 돌려주세요. `'add 5'`는 5를 맨 뒤에 넣고, `'front 3'`은 3을 맨 앞에 넣고, `'pop'`은 맨 뒤를 뺍니다(비어 있으면 무시).",
          sig: "def solution(cmds):",
          tests: [
            ["['add 1', 'add 2', 'front 0', 'pop']", "[0, 1]"],
            ["['pop', 'add 7']", "[7]"],
            ["[]", "[]"],
          ],
          hint: "cmd.split()으로 나누면 ['add', '5']. 숫자는 int()로 바꿔 넣으세요.",
          answer: t`
            def solution(cmds):
                arr = []
                for cmd in cmds:
                    parts = cmd.split()
                    if parts[0] == "add":
                        arr.append(int(parts[1]))
                    elif parts[0] == "front":
                        arr.insert(0, int(parts[1]))
                    elif arr:
                        arr.pop()
                return arr
          `,
        },
      ],
    },
    {
      id: "enumerate-zip",
      title: "enumerate와 zip",
      body: t`
        - \`for i, x in enumerate(arr):\` 위치와 값을 함께. \`enumerate(arr, 1)\`이면 1부터 셉니다.
        - \`for a, b in zip(xs, ys):\` 두 리스트를 나란히. 짧은 쪽이 끝나면 멈춥니다.
        - \`zip(arr, arr[1:])\` 바로 이웃한 두 원소 쌍 (앞, 뒤)
        - \`range(len(arr))\`로 인덱스를 돌려 \`arr[i]\`를 꺼내는 것보다 읽기 쉽고 실수가 적습니다.
      `,
      example: t`
        names = ["kim", "lee", "park"]
        scores = [90, 85, 77]
        for i, name in enumerate(names, 1):
            print(i, name)
        for name, score in zip(names, scores):
            print(name, score)
        arr = [1, 4, 9, 16]
        print([b - a for a, b in zip(arr, arr[1:])])   # 이웃한 차이 [3, 5, 7]
      `,
      tasks: [
        {
          id: "enumerate-zip-1",
          q: "`arr`에서 값이 `x`인 위치(인덱스)를 모두 리스트로 돌려주세요.",
          sig: "def solution(arr, x):",
          tests: [
            ["[1, 2, 1, 3, 1], 1", "[0, 2, 4]"],
            ["[5], 3", "[]"],
          ],
          hint: "[i for i, v in enumerate(arr) if ...]",
          answer: t`
            def solution(arr, x):
                return [i for i, v in enumerate(arr) if v == x]
          `,
        },
        {
          id: "enumerate-zip-2",
          q: "`arr`에서 바로 앞 원소보다 커진 횟수를 돌려주세요.",
          sig: "def solution(arr):",
          tests: [
            ["[1, 2, 2, 5, 3, 4]", "3"],
            ["[3]", "0"],
            ["[5, 4, 3]", "0"],
          ],
          hint: "zip(arr, arr[1:])로 (앞, 뒤) 쌍을 만들고 뒤 > 앞인 것을 셉니다. True는 1로 더해집니다.",
          answer: t`
            def solution(arr):
                return sum(b > a for a, b in zip(arr, arr[1:]))
          `,
        },
      ],
    },
    {
      id: "builtins",
      title: "sum, max, min, any, all",
      body: t`
        - \`sum\`, \`max\`, \`min\`, \`len\`은 반복문 없이 한 번에. 빈 리스트의 max는 에러이니 \`max(arr, default=0)\`.
        - \`max(words, key=len)\`: 기준을 정해 고르기. 같으면 **먼저 나온 것**을 줍니다.
        - \`arr.index(max(arr))\` 최댓값의 (처음) 위치
        - \`sum(1 for x in arr if 조건)\` 조건에 맞는 개수, \`any(...)\` 하나라도, \`all(...)\` 모두
      `,
      example: t`
        arr = [3, 9, 2, 9, 4]
        print(sum(arr), max(arr), min(arr), len(arr))
        print(arr.index(max(arr)))                 # 1
        words = ["kiwi", "banana", "fig"]
        print(max(words, key=len), min(words, key=len))
        print(any(x > 8 for x in arr), all(x > 1 for x in arr))
        print(max([], default=0))
        print(sum(1 for x in arr if x % 2 == 1))   # 홀수 개수 3
      `,
      tasks: [
        {
          id: "builtins-1",
          q: "점수 리스트 `scores`에서 평균 이상인 점수의 개수를 돌려주세요.",
          sig: "def solution(scores):",
          tests: [
            ["[10, 20, 30]", "2"],
            ["[5, 5]", "2"],
            ["[1, 2, 3, 10]", "1"],
          ],
          hint: "평균은 sum(scores) / len(scores).",
          answer: t`
            def solution(scores):
                avg = sum(scores) / len(scores)
                return sum(1 for s in scores if s >= avg)
          `,
        },
        {
          id: "builtins-2",
          q: "단어 리스트 `words`에서 가장 긴 단어를 돌려주세요. 길이가 같으면 먼저 나온 단어입니다.",
          sig: "def solution(words):",
          tests: [
            ["['ab', 'abc', 'xyz']", "'abc'"],
            ["['a']", "'a'"],
            ["['hi', 'yo']", "'hi'"],
          ],
          hint: "max에 key=len을 주면 됩니다.",
          answer: t`
            def solution(words):
                return max(words, key=len)
          `,
        },
      ],
    },
  ],
};

export const string: Part = {
  id: "string",
  title: "문자열",
  week: 1,
  intro: "문자열은 고칠 수 없는 리스트라고 생각하면 됩니다. 쪼개고, 붙이고, 글자 하나씩 보는 연습입니다.",
  drills: [
    {
      id: "str-methods",
      title: "쪼개고 붙이기: split, join",
      body: t`
        - \`s.split()\` 공백(여러 칸도)으로 나눠 리스트로. \`s.split(",")\`은 쉼표 하나하나로 나눕니다(빈 문자열이 생길 수 있음).
        - \`" ".join(words)\` 리스트를 문자열로 붙이기. 원소가 **문자열**이어야 합니다(숫자면 \`map(str, arr)\`).
        - \`strip()\` 양끝 공백 제거, \`replace(a, b)\`, \`upper()\`, \`lower()\`, \`startswith()\`, \`count()\`, \`find()\`(없으면 -1)
        - 메서드는 원래 문자열을 바꾸지 않고 **새 문자열을 돌려줍니다**. \`s.upper()\`만 쓰고 끝내면 아무 일도 안 일어납니다.
      `,
      example: t`
        s = "  hello   python world  "
        words = s.split()
        print(words)                  # ['hello', 'python', 'world']
        print("-".join(words))        # hello-python-world
        print("a,b,,c".split(","))    # ['a', 'b', '', 'c']
        print("|" + s.strip() + "|")
        print("banana".replace("a", "o"), "banana".count("a"), "banana".find("n"))
        print(" ".join(map(str, [1, 2, 3])))
      `,
      tasks: [
        {
          id: "str-methods-1",
          q: "문장 `s`의 단어 순서를 뒤집은 문장을 돌려주세요. 단어 사이는 공백 하나로 합니다.",
          sig: "def solution(s):",
          tests: [
            ["'I love python'", "'python love I'"],
            ["'  a  b '", "'b a'"],
            ["'one'", "'one'"],
          ],
          hint: "split() → [::-1] → ' '.join()",
          answer: t`
            def solution(s):
                return " ".join(s.split()[::-1])
          `,
        },
        {
          id: "str-methods-2",
          q: "각 단어의 첫 글자는 대문자, 나머지는 소문자로 바꾼 문장을 돌려주세요. 단어 사이는 공백 하나입니다.",
          sig: "def solution(s):",
          tests: [
            ["'hello WORLD'", "'Hello World'"],
            ["'3people unFollowed me'", "'3people Unfollowed Me'"],
          ],
          hint: "단어 w마다 w[0].upper() + w[1:].lower()",
          answer: t`
            def solution(s):
                return " ".join(w[0].upper() + w[1:].lower() for w in s.split())
          `,
        },
      ],
    },
    {
      id: "str-char",
      title: "글자 하나씩: ord와 chr",
      body: t`
        - \`for c in s:\` 글자 하나씩. \`c.isdigit()\`, \`c.isalpha()\`, \`c.isupper()\`, \`c.islower()\`
        - \`ord("a")\`는 97, \`chr(97)\`은 \`"a"\`. 알파벳 순번(0부터)은 \`ord(c) - ord("a")\`
        - n칸 밀기(z 다음 a): \`chr((ord(c) - ord("a") + n) % 26 + ord("a"))\`
        - 알파벳별 개수를 셀 때 \`cnt = [0] * 26\` 후 \`cnt[ord(c) - ord("a")] += 1\`도 자주 씁니다.
      `,
      example: t`
        print(ord("a"), ord("A"), chr(98))
        print(ord("d") - ord("a"))                          # 3
        print(chr((ord("y") - ord("a") + 3) % 26 + ord("a")))  # b
        s = "a1B2c3"
        print([c for c in s if c.isdigit()], [c for c in s if c.isalpha()])
        cnt = [0] * 26
        for c in "banana":
            cnt[ord(c) - ord("a")] += 1
        print(cnt[:3])   # a 3, b 1, c 0
      `,
      tasks: [
        {
          id: "str-char-1",
          q: "시저 암호: 알파벳을 `n`칸 뒤로 밀어 주세요(z 다음은 a, Z 다음은 A). 대소문자는 유지하고 공백은 그대로 둡니다. `n`은 1~25입니다.",
          sig: "def solution(s, n):",
          tests: [
            ["'AB', 1", "'BC'"],
            ["'z', 1", "'a'"],
            ["'a B z', 4", "'e F d'"],
          ],
          hint: "대문자면 기준을 ord('A'), 소문자면 ord('a')로. 결과 글자를 리스트에 모아 ''.join",
          answer: t`
            def solution(s, n):
                out = []
                for c in s:
                    if c.isupper():
                        out.append(chr((ord(c) - ord("A") + n) % 26 + ord("A")))
                    elif c.islower():
                        out.append(chr((ord(c) - ord("a") + n) % 26 + ord("a")))
                    else:
                        out.append(c)
                return "".join(out)
          `,
        },
        {
          id: "str-char-2",
          q: "문자열 `s` 안의 숫자 글자들을 모두 더한 값을 돌려주세요.",
          sig: "def solution(s):",
          tests: [
            ["'aAb1B2cC34oOp'", "10"],
            ["'abc'", "0"],
          ],
          hint: "c.isdigit()인 글자만 int(c)로 바꿔 sum",
          answer: t`
            def solution(s):
                return sum(int(c) for c in s if c.isdigit())
          `,
        },
      ],
    },
    {
      id: "str-build",
      title: "문자열 고치기: 리스트로 바꿨다가 join",
      body: t`
        - 문자열은 고칠 수 없습니다. \`s[0] = "H"\`는 TypeError.
        - 고칠 일이 있으면 \`chars = list(s)\`로 바꿔서 고치고 \`"".join(chars)\`로 되돌립니다.
        - 결과를 한 글자씩 만들 때는 리스트에 \`append\`하고 마지막에 한 번 \`join\`하는 습관을 들이세요.
        - 공백이 여러 개일 수 있는 문장을 단어별로 다룰 때 \`split(" ")\`은 빈 문자열을 남겨 공백 수를 보존합니다.
      `,
      example: t`
        s = "hello"
        # s[0] = "H"   ← TypeError
        chars = list(s)
        chars[0] = "H"
        print("".join(chars))
        out = []
        for c in "a1b2":
            out.append(c * 2)
        print("".join(out))          # aa11bb22
        print("a  b".split(" "))     # ['a', '', 'b']
      `,
      tasks: [
        {
          id: "str-build-1",
          q: "대문자는 소문자로, 소문자는 대문자로 바꾼 문자열을 돌려주세요(`swapcase` 없이). 다른 글자는 그대로 둡니다.",
          sig: "def solution(s):",
          tests: [
            ["'cccCCC'", "'CCCccc'"],
            ["'aB1'", "'Ab1'"],
          ],
          hint: "글자마다 isupper()면 lower(), 아니면 upper() (숫자는 upper()해도 그대로)",
          answer: t`
            def solution(s):
                return "".join(c.lower() if c.isupper() else c.upper() for c in s)
          `,
        },
        {
          id: "str-build-2",
          q: "각 단어에서 짝수 번째(0, 2, 4, …) 글자는 대문자, 홀수 번째 글자는 소문자로 바꿔 주세요. 단어마다 0부터 다시 셉니다. 공백은 그대로(여러 칸이면 여러 칸) 둡니다.",
          sig: "def solution(s):",
          tests: [
            ["'try hello world'", "'TrY HeLlO WoRlD'"],
            ["'  ab'", "'  Ab'"],
            ["'a'", "'A'"],
          ],
          hint: "s.split(' ')로 나누면 공백 수가 보존됩니다. 단어 안에서 enumerate.",
          answer: t`
            def solution(s):
                words = []
                for w in s.split(" "):
                    words.append("".join(c.upper() if i % 2 == 0 else c.lower() for i, c in enumerate(w)))
                return " ".join(words)
          `,
        },
      ],
    },
    {
      id: "str-num",
      title: "숫자와 문자열 오가기, 진법",
      body: t`
        - \`str(n)\`, \`int(s)\`. 자릿수 리스트는 \`list(map(int, str(n)))\`, 자릿수 합은 \`sum(map(int, str(n)))\`
        - 2진수 문자열 → 정수 \`int("1010", 2)\`, 정수 → 2진수 \`bin(10)[2:]\` 또는 \`format(10, "b")\`
        - 앞을 0으로 채우기 \`str(5).zfill(3)\` → \`"005"\`, \`f"{5:03d}"\`도 같습니다.
        - 숫자 문자열끼리 비교하면 사전순입니다: \`"10" < "9"\`가 True. 크기를 비교하려면 int로 바꾸세요.
      `,
      example: t`
        n = 4827
        print(list(map(int, str(n))), sum(map(int, str(n))))
        print(int("1010", 2), bin(10), bin(10)[2:], format(10, "b"))
        print(int("ff", 16), format(255, "x"))
        print(str(5).zfill(3), f"{5:03d}")
        print("10" < "9", 10 < 9)
      `,
      tasks: [
        {
          id: "str-num-1",
          q: "정수 `n`의 각 자릿수를 큰 것부터 늘어놓아 만든 정수를 돌려주세요.",
          sig: "def solution(n):",
          tests: [
            ["118372", "873211"],
            ["5", "5"],
            ["100", "100"],
          ],
          hint: "str(n)을 sorted(..., reverse=True) → join → int",
          answer: t`
            def solution(n):
                return int("".join(sorted(str(n), reverse=True)))
          `,
        },
        {
          id: "str-num-2",
          q: "2진수 문자열 `a`, `b`를 더한 결과를 2진수 문자열로 돌려주세요.",
          sig: "def solution(a, b):",
          tests: [
            ["'10', '11'", "'101'"],
            ["'0', '0'", "'0'"],
            ["'1111', '1'", "'10000'"],
          ],
          hint: "int(a, 2)로 정수로 바꿔 더하고 bin(...)[2:]",
          answer: t`
            def solution(a, b):
                return bin(int(a, 2) + int(b, 2))[2:]
          `,
        },
      ],
    },
    {
      id: "str-runs",
      title: "연속 구간 세기",
      body: t`
        - "같은 글자가 이어진 구간"은 앞 글자와 비교하며 개수를 세다가, 달라지는 순간 기록하고 1로 되돌립니다.
        - 마지막 구간은 반복문이 끝난 뒤 **한 번 더 기록**해야 합니다. 가장 흔한 실수입니다.
        - \`itertools.groupby(s)\`를 쓰면 구간을 바로 얻습니다.
      `,
      example: t`
        from itertools import groupby

        s = "aaabccdddd"
        print([(k, len(list(g))) for k, g in groupby(s)])

        runs = []
        cnt = 1
        for i in range(1, len(s)):
            if s[i] == s[i - 1]:
                cnt += 1
            else:
                runs.append((s[i - 1], cnt))
                cnt = 1
        runs.append((s[-1], cnt))   # 마지막 구간
        print(runs)
      `,
      tasks: [
        {
          id: "str-runs-1",
          q: "같은 글자가 이어지면 `글자+개수`로 압축한 문자열을 돌려주세요. 한 번만 나오면 숫자는 붙이지 않습니다. `s`는 비어 있지 않습니다.",
          sig: "def solution(s):",
          tests: [
            ["'aaabccdddd'", "'a3bc2d4'"],
            ["'abc'", "'abc'"],
            ["'zzzzzzzzzzzz'", "'z12'"],
          ],
          hint: "구간 (글자, 개수)를 구한 뒤, 개수가 1이면 글자만, 아니면 글자 + str(개수)",
          answer: t`
            def solution(s):
                out = []
                cnt = 1
                for i in range(1, len(s) + 1):
                    if i < len(s) and s[i] == s[i - 1]:
                        cnt += 1
                    else:
                        out.append(s[i - 1] + (str(cnt) if cnt > 1 else ""))
                        cnt = 1
                return "".join(out)
          `,
        },
        {
          id: "str-runs-2",
          q: "0과 1로 된 문자열 `s`에서 1이 연속으로 이어진 가장 긴 길이를 돌려주세요.",
          sig: "def solution(s):",
          tests: [
            ["'1101110'", "3"],
            ["'000'", "0"],
            ["'1'", "1"],
          ],
          hint: "직접 세도 되고, s.split('0')으로 1 덩어리만 남겨 가장 긴 길이를 봐도 됩니다.",
          answer: t`
            def solution(s):
                return max(len(chunk) for chunk in s.split("0"))
          `,
        },
      ],
    },
  ],
};
