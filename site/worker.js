/* 브라우저 안에서 파이썬 3.12를 실행하는 일꾼. py.js 가 부른다.
   play: 게임처럼 묻고 답하며 실행한다. judge: 입력을 한꺼번에 넣고 출력을 모은다. */
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const MAIN = `
import io, json, sys, asyncio
import engine
from js import postMessage
from pyodide.ffi import to_js
from js import Object

def _post(**kw):
    postMessage(to_js(kw, dict_converter=Object.fromEntries))

class _Out(io.TextIOBase):
    def __init__(self, live):
        self.live, self.parts, self.size = live, [], 0
    def writable(self):
        return True
    def write(self, s):
        self.size += len(s)
        if self.size > 200000:
            raise engine.TooLong
        if self.live:
            _post(type="out", text=s)
        else:
            self.parts.append(s)
        return len(s)

_wait = None

def _answer(text):
    if _wait and not _wait.done():
        _wait.set_result(text)

def _stop():
    if _wait and not _wait.done():
        _wait.set_exception(engine.Stop())
        return True
    return False

async def _play(code, args):
    global _wait
    out, files = _Out(True), {engine.FILE: code}
    loop = asyncio.get_event_loop()

    async def ask(prompt=""):
        global _wait
        info = engine.peek(sys._getframe(1), files)
        if str(prompt):
            out.write(str(prompt))
        out.size = 0
        _wait = loop.create_future()
        _post(type="ask", info=json.dumps(info, ensure_ascii=False))
        return await _wait

    async def nap(seconds=0):
        global _wait
        _wait = loop.create_future()
        handle = loop.call_later(max(0, float(seconds)), lambda f=_wait: f.done() or f.set_result(None))
        try:
            await _wait
        finally:
            handle.cancel()

    space = {"__name__": "__main__", "input": ask, "__sleep__": nap, "__settle__": engine.settle}
    old = sys.stdout, sys.stderr, sys.argv
    sys.stdout = sys.stderr = out
    sys.argv = ["main.py", *args]
    kind, text, line = "ok", "", None
    try:
        made = engine.compile_all(files, {"input"}, set())[engine.FILE]
        result = eval(made, space)
        if result is not None:
            await result
    except SystemExit:
        pass
    except engine.Stop:
        kind = "stop"
    except engine.TooLong:
        kind = "long"
    except BaseException as e:
        kind = type(e).__name__
        text, line, _ = engine.explain(e, files)
    finally:
        sys.stdout, sys.stderr, sys.argv = old
        _wait = None
    _post(type="end", kind=kind, err=text, line=line)

def _judge(id, code, given):
    out, files = _Out(False), {engine.FILE: code}
    old = sys.stdin, sys.stdout, sys.stderr
    sys.stdin, sys.stdout, sys.stderr = io.StringIO(given + "\\n"), out, out
    kind, text = "", ""
    try:
        exec(compile(code, engine.FILE, "exec"), {"__name__": "__main__"})
    except SystemExit:
        pass
    except engine.TooLong:
        kind = "long"
    except BaseException as e:
        kind = type(e).__name__
        text, _, _ = engine.explain(e, files)
    finally:
        sys.stdin, sys.stdout, sys.stderr = old
    _post(type="done", id=id, kind=kind, err=text, out="".join(out.parts))
`;
let py;
const loading = (async () => {
  importScripts(PYODIDE + 'pyodide.js');
  const [p, code] = await Promise.all([loadPyodide({ indexURL: PYODIDE }), fetch('engine.py').then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })]);
  py = p; py.FS.writeFile('/home/pyodide/engine.py', code); py.runPython(MAIN);
})();
loading.then(() => postMessage({ type: 'ready' }), (e) => postMessage({ type: 'fail', why: String(e) }));
const call = (name, ...args) => { const f = py.globals.get(name), r = f(...args); f.destroy(); return r; };
onmessage = async ({ data: d }) => {
  await loading;
  try {
    if (d.type === 'play') { await py.loadPackagesFromImports(d.code); await call('_play', d.code, py.toPy(d.args || [])); }
    else if (d.type === 'answer') call('_answer', d.text);
    else if (d.type === 'stop') call('_stop');
    else if (d.type === 'judge') call('_judge', d.id, d.code, d.input);
  } catch (e) { postMessage(d.type === 'judge' ? { type: 'done', id: d.id, kind: 'Crash', out: '', err: '' } : { type: 'end', kind: 'Crash', err: String(e.message || e).slice(-400) }); }
};
