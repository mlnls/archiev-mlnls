// 브라우저 안에서 파이썬(Pyodide)을 돌리는 워커입니다.
// 무한 루프가 나면 메인 쪽(src/runner.ts)이 이 워커를 통째로 끊고 새로 띄웁니다.
importScripts("https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js");

let ready = null;
let grade = null;

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === "init") {
    ready = (async () => {
      const py = await loadPyodide();
      py.runPython(msg.harness);
      grade = py.globals.get("grade");
    })();
    try {
      await ready;
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "fatal", error: String(err) });
    }
    return;
  }
  if (msg.type === "run") {
    try {
      await ready;
      self.postMessage({ type: "result", id: msg.id, result: grade(msg.code, msg.spec) });
    } catch (err) {
      self.postMessage({ type: "result", id: msg.id, error: String(err) });
    }
  }
};
