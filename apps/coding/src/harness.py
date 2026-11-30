# 채점기. 브라우저(Pyodide 워커)와 테스트(test/check.py, 로컬 python3)가 같은 파일을 씁니다.
# grade(code, spec_json) -> json 문자열
#   spec.mode == "func": tests = [[인자 식, 기대값 식], ...]  solution(*인자)를 기대값과 비교
#   spec.mode == "io":   tests = [[표준 입력, 기대 출력], ...]  print 결과를 줄 단위로 비교
#   spec.mode == "run":  그냥 실행하고 출력과 에러를 돌려줌
import copy
import io
import json
import linecache
import re
import sys
import traceback

FILE = "<내 코드>"
OUT_LIMIT = 4000


class _Out(io.StringIO):
    def write(self, s):
        if self.tell() > OUT_LIMIT:
            return len(s)
        return super().write(s)


def _short(s, n=400):
    return s if len(s) <= n else s[:n] + " …(생략)"


def _err(e):
    if e is None:
        return ""
    if isinstance(e, RecursionError):
        hint = "\n재귀가 너무 깊습니다. 종료 조건을 확인하거나 반복문(스택, 큐)으로 바꿔 보세요."
    else:
        hint = ""
    if isinstance(e, SyntaxError):
        text = "".join(traceback.format_exception_only(type(e), e))
    else:
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == FILE]
        lines = [f"  {f.lineno}번째 줄: {(f.line or '').strip()}" for f in frames[-4:]]
        text = "\n".join(lines + ["".join(traceback.format_exception_only(type(e), e))])
    text = re.sub(r'File "<내 코드>", line (\d+)', r"\1번째 줄", text)
    return text.rstrip() + hint


def _capture(fn, stdin=""):
    out = _Out()
    old = sys.stdout, sys.stdin
    sys.stdout, sys.stdin = out, io.StringIO(stdin)
    try:
        return fn(), out.getvalue(), None
    except SystemExit as e:
        return None, out.getvalue(), (e if e.code not in (None, 0) else None)
    except BaseException as e:  # noqa: BLE001 사용자 코드의 어떤 에러든 보여 줍니다
        return None, out.getvalue(), e
    finally:
        sys.stdout, sys.stdin = old


def _norm(x):
    # 튜플과 리스트, dict 하위 클래스(defaultdict, Counter)를 같은 것으로 봅니다
    if isinstance(x, (list, tuple)):
        return [_norm(v) for v in x]
    if isinstance(x, dict):
        return {k: _norm(v) for k, v in x.items()}
    return x


def _same(got, want, cmp):
    g, w = _norm(got), _norm(want)
    if cmp == "unordered" and isinstance(g, list) and isinstance(w, list):
        return sorted(g, key=repr) == sorted(w, key=repr)
    if isinstance(w, float) or isinstance(g, float):
        try:
            return abs(g - w) < 1e-6
        except TypeError:
            return False
    return g == w


def _lines(s):
    return [line.rstrip() for line in s.rstrip().splitlines()]


def grade(code, spec_json):
    spec = json.loads(spec_json)
    mode = spec["mode"]
    linecache.cache[FILE] = (len(code), None, code.splitlines(True), FILE)
    try:
        compiled = compile(code, FILE, "exec")
    except SyntaxError as e:
        return json.dumps({"err": _err(e)}, ensure_ascii=False)

    def run_module(ns):
        exec(compiled, ns)

    if mode == "run":
        _, out, e = _capture(lambda: run_module({"__name__": "__main__"}), spec.get("stdin", ""))
        return json.dumps({"out": out, "err": _err(e)}, ensure_ascii=False)

    cases = []
    for given, expected in spec["tests"]:
        if mode == "io":
            _, out, e = _capture(lambda: run_module({"__name__": "__main__"}), given)
            ok = e is None and _lines(out) == _lines(expected)
            cases.append({"ok": ok, "input": given, "want": expected, "got": _short(out, 2000), "out": "", "err": _err(e)})
            continue
        args = eval(f"({given},)") if given.strip() else ()
        want = eval(expected)
        ns = {"__name__": "__main__"}

        def call():
            run_module(ns)
            fn = ns.get("solution")
            if not callable(fn):
                raise NameError("solution 함수가 없습니다. def solution(...): 으로 시작하세요.")
            return fn(*copy.deepcopy(args))

        got, out, e = _capture(call)
        ok = e is None and _same(got, want, spec.get("cmp"))
        cases.append(
            {
                "ok": ok,
                "input": given,
                "want": _short(repr(want)),
                "got": "" if e else _short(repr(got)),
                "out": _short(out, 1500),
                "err": _err(e),
            }
        )
    return json.dumps({"cases": cases}, ensure_ascii=False)
