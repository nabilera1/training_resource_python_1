/* source/pingpong 의 pygame 코드를 브라우저에서 실행한다. 화면을 그려야 해서 일꾼이 아닌 이 창에서 돌린다 */
(() => {
  const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/', FONT = 'https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/Galmuri11-Bold.ttf';
  const $ = (id) => document.getElementById(id), cv = $('canvas'), cover = $('cover'), msg = $('msg'), PARTS = ['game.py', 'ball.py', 'paddle.py', 'scoreboard.py', 'constants.py'];
  const SETS = [
    { t: '완성본: main.py', files: ['main.py', ...PARTS] }, { t: '핑퐁 플러스: 컴퓨터와 대결', files: ['pong_plus.py', ...PARTS] },
    { t: '14차시 1단계: 게임 루프', files: ['steps/step1_game_loop.py'] }, { t: '15차시 2단계: 패들 클래스', files: ['steps/step2_paddle_class.py'] }, { t: '16차시 3단계: 공의 반사', files: ['steps/step3_ball_bounce.py'] },
  ];
  const first = {}, code = {};
  let set = SETS[0], file = '', py = null, booting = null, running = false;
  $('set').innerHTML = SETS.map((s, i) => `<option value="${i}">${s.t}</option>`).join('');
  const ed = makeEditor($('code'), 'pygame 코드', () => run());
  ed.onchange = () => { code[file] = ed.value; };
  const show = (f) => { file = f; ed.value = code[f]; [...$('files').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === f)); };
  async function choose(i) {
    set = SETS[i];
    try { await Promise.all(set.files.map(async (f) => { if (f in code) return; const r = await fetch(`../source/pingpong/${f}`); if (!r.ok) throw new Error(r.status); first[f] = code[f] = await r.text(); })); } catch (_) { msg.textContent = '코드를 불러오지 못했습니다. 새로 고침 해 주세요.'; return; }
    $('files').replaceChildren(...set.files.map((f) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.f = f; b.textContent = f.split('/').pop(); b.addEventListener('click', () => show(f)); return b; }));
    show(set.files[0]);
  }
  const RUN = `
import asyncio, importlib.abc, importlib.util, os, sys, time, json
os.environ["SDL_EMSCRIPTEN_KEYBOARD_ELEMENT"] = "#canvas"      # 코드 칸에 쓰는 글자를 게임이 가로채지 않게
import pygame
import engine

_font = pygame.font.Font if pygame.font else None
pygame.font.SysFont = lambda name, size, bold=False, italic=False: pygame.font.Font("/home/pyodide/font.ttf", max(8, round(size * 0.8)))
_flag = {"stop": False, "next": 0.0}

async def _tick(clock, amount=60):
    """clock.tick(FPS) 와 pygame.time.wait(밀리초) 자리에서 브라우저에게 차례를 넘긴다"""
    if clock is pygame.time:
        await asyncio.sleep(amount / 1000)
        return amount
    now = time.perf_counter()
    _flag["next"] = max(_flag["next"] + 1 / (amount or 60), now - 0.05)
    await asyncio.sleep(max(0, _flag["next"] - now))
    if _flag["stop"]:
        raise engine.Stop
    return clock.tick()

class _Loader(importlib.abc.MetaPathFinder, importlib.abc.Loader):
    def __init__(self, codes):
        self.codes = codes
    def find_spec(self, name, path=None, target=None):
        return importlib.util.spec_from_loader(name, self) if name + ".py" in self.codes else None
    def exec_module(self, module):
        module.__dict__.update(_tools)
        exec(self.codes[module.__name__ + ".py"], module.__dict__)

_tools = {"__settle__": engine.settle, "__tick__": _tick}

async def _run_pygame(files, main):
    files = {k.split("/")[-1]: v for k, v in json.loads(files).items()}
    main = main.split("/")[-1]
    for name in files:
        sys.modules.pop(name[:-3], None)
    _flag.update(stop=False, next=0.0)
    finder, answer = None, {"kind": "ok"}
    try:
        codes = engine.compile_all(files, set(), {"tick", "wait", "delay"})
        finder = _Loader(codes)
        sys.meta_path.insert(0, finder)
        result = eval(codes[main], {"__name__": "__main__", **_tools})
        if result is not None:
            await result
    except (engine.Stop, SystemExit):
        answer = {"kind": "stop"}
    except BaseException as e:
        text, line, where = engine.explain(e, files)
        answer = {"kind": type(e).__name__, "err": text, "line": line, "file": where}
    finally:
        if finder in sys.meta_path:
            sys.meta_path.remove(finder)
        pygame.display.quit()
        pygame.event.pump() if pygame.display.get_init() else None
    return json.dumps(answer, ensure_ascii=False)
`;
  const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const bytes = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return new Uint8Array(await r.arrayBuffer()); };
  function boot() {
    booting ??= (async () => {
      const say = (t) => { cover.textContent = t; };
      say('파이썬을 켜고 있습니다'); await script(CDN + 'pyodide.js');
      const p = await loadPyodide({ indexURL: CDN });
      say('pygame을 가져오고 있습니다'); const [font, helper] = await Promise.all([bytes(FONT), bytes('engine.py'), p.loadPackage('pygame-ce')]);
      p.FS.writeFile('/home/pyodide/font.ttf', font); p.FS.writeFile('/home/pyodide/engine.py', helper);
      p.canvas.setCanvas2D(cv); p.runPython(RUN); py = p;
    })().catch((e) => { booting = null; throw e; });
    return booting;
  }
  const state = (on) => { running = on; $('run').disabled = $('set').disabled = $('reset').disabled = on; $('stop').hidden = !on; };
  async function run() {
    if (running) return;
    state(true); msg.replaceChildren(); ed.mark(0); cover.hidden = false; cover.style.display = '';
    try { await boot(); } catch (_) { cover.textContent = 'pygame을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; state(false); return; }
    cover.style.display = 'none'; cv.focus({ preventScroll: true });
    const f = py.globals.get('_run_pygame');
    let r; try { r = JSON.parse(await f(JSON.stringify(Object.fromEntries(set.files.map((x) => [x, code[x]]))), set.files[0])); } catch (e) { r = { kind: 'Crash', err: String(e.message || e).slice(-500) }; }
    f.destroy(); state(false);
    if (r.err) {
      const at = set.files.find((x) => x.split('/').pop() === r.file); if (at) { show(at); ed.mark(r.line); }
      msg.innerHTML = `<div class="errbox">${esc(r.err)}</div>`; cover.style.display = ''; cover.textContent = '오류가 나서 멈췄습니다. 아래 내용을 확인하세요';
    } else { cover.style.display = ''; cover.textContent = '게임이 끝났습니다. 다시 하려면 실행하기를 누르세요'; }
  }
  $('run').addEventListener('click', run);
  $('stop').addEventListener('click', () => py?.runPython('_flag["stop"] = True'));
  $('set').addEventListener('change', (e) => choose(e.target.value));
  $('reset').addEventListener('click', () => { if (set.files.some((f) => code[f] !== first[f]) && !confirm('고친 코드를 지우고 처음 코드로 되돌릴까요?')) return; set.files.forEach((f) => { code[f] = first[f]; }); show(file); });
  const KEYS = { w: ['KeyW', 87], s: ['KeyS', 83], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40] };
  document.querySelectorAll('.pad button').forEach((b) => {
    const send = (type) => { const [c, n] = KEYS[b.dataset.key], e = new KeyboardEvent(type, { key: b.dataset.key, code: c, bubbles: true, cancelable: true }); ['keyCode', 'which'].forEach((k) => Object.defineProperty(e, k, { value: n })); cv.dispatchEvent(e); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); send('keydown'); }); ['pointerup', 'pointercancel'].forEach((t) => b.addEventListener(t, () => send('keyup'))); b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // 위 실험에서 고른 값을 constants.py 에 써넣는다
  window.usePong = async (v) => {
    if (running) return;
    if (!set.files.includes('constants.py')) { $('set').value = 0; await choose(0); }
    Object.entries(v).forEach(([k, x]) => { code['constants.py'] = code['constants.py'].replace(new RegExp(`^${k} = \\d+`, 'm'), `${k} = ${x}`); });
    show('constants.py'); const n = code['constants.py'].split('\n').findIndex((l) => l.startsWith('PADDLE_WIDTH')) + 1; ed.mark(n);
    document.querySelector('.task').scrollIntoView(); $('run').focus({ preventScroll: true });
  };
  choose(0);
})();
