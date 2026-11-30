# 모범 답안과 예시를 브라우저와 같은 채점기(src/harness.py)로 돌려 봅니다.
# 표준 입력: [{"id", "code", "spec", "expect": "pass" | "fail" | "clean"}]
# 표준 출력: 기대와 다른 것들의 목록(JSON)
import json
import pathlib
import sys

ns = {}
exec((pathlib.Path(__file__).parent.parent / "src" / "harness.py").read_text(encoding="utf-8"), ns)
grade = ns["grade"]

problems = []
for job in json.load(sys.stdin):
    res = json.loads(grade(job["code"], json.dumps(job["spec"])))
    if job["expect"] == "clean":
        if res.get("err"):
            problems.append({"id": job["id"], "err": res["err"]})
        continue
    cases = res.get("cases") or []
    passed = bool(cases) and all(c["ok"] for c in cases)
    if job["expect"] == "pass" and not passed:
        problems.append({"id": job["id"], "err": res.get("err"), "bad": [c for c in cases if not c["ok"]]})
    if job["expect"] == "fail" and passed:
        problems.append({"id": job["id"], "err": "시작 코드가 그대로 통과합니다"})
print(json.dumps(problems, ensure_ascii=False, indent=1))
