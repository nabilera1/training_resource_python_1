/* 파이썬 일꾼(worker.js)과 이야기하는 부분. PY.play / PY.answer / PY.stop / PY.judge */
const PY = (() => {
  let worker, ready, seq = 0, live = null, job = null;
  const url = new URL('worker.js', document.currentScript.src).href;
  function boot() {
    if (ready) return ready;
    ready = new Promise((ok, no) => {
      const fail = () => { kill(); no(new Error('파이썬을 불러오지 못했습니다')); };
      try { worker = new Worker(url); } catch (_) { fail(); return; }
      worker.onerror = fail;
      worker.onmessage = ({ data: d }) => {
        if (d.type === 'ready') ok();
        else if (d.type === 'fail') fail();
        else if (d.type === 'done') { if (job && job.id === d.id) { const j = job; job = null; clearTimeout(j.timer); j.ok(d); } }
        else if (live) { const l = live; if (d.type === 'end') live = null; l[d.type](d.type === 'ask' ? JSON.parse(d.info) : d); }
      };
    });
    return ready;
  }
  function kill() { worker?.terminate(); worker = ready = null; }
  return {
    get warm() { return !!ready; },
    boot,
    // on = { out({text}), ask({line, stack, vars}), end({kind, err, line}) }
    async play(code, args, on) { await boot(); live = on; live.waiting = false; const ask = on.ask; live.ask = (x) => { on.waiting = true; ask(x); }; worker.postMessage({ type: 'play', code, args }); },
    answer(text) { if (live) live.waiting = false; worker?.postMessage({ type: 'answer', text }); },
    // 입력을 기다리는 중이면 얌전히 멈추고, 계산 중이면 일꾼을 새로 띄운다
    stop() {
      if (!live) return;
      const l = live;
      if (l.waiting) { worker.postMessage({ type: 'stop' }); return; }
      worker?.postMessage({ type: 'stop' });
      setTimeout(() => { if (live === l) { kill(); live = null; l.end({ kind: 'stop' }); } }, 300);
    },
    async judge(code, input, seconds = 10) {
      await boot();
      return new Promise((ok) => {
        const id = ++seq;
        job = { id, ok, timer: setTimeout(() => { job = null; kill(); ok({ kind: 'time', out: '', err: '' }); }, seconds * 1000) };
        worker.postMessage({ type: 'judge', id, code, input });
      });
    },
    cancel() { if (job) { const j = job; job = null; clearTimeout(j.timer); kill(); j.ok({ kind: 'stop', out: '', err: '' }); } },
    tips: {
      SyntaxError: '괄호, 따옴표, 콜론(:)이 빠지지 않았는지 그 줄과 바로 윗줄을 살펴보세요.',
      IndentationError: '들여쓰기 칸 수를 맞춰 보세요. 콜론(:)으로 끝난 줄 다음은 4칸 들여 씁니다.',
      TabError: '탭과 띄어쓰기가 섞여 있습니다. 띄어쓰기 4칸으로 통일하세요.',
      NameError: '변수나 함수 이름의 철자와 대소문자를 확인하세요. 만들기 전에 쓰지 않았는지도 살펴보세요.',
      TypeError: 'input()으로 받은 값은 문자열입니다. 계산하거나 비교하기 전에 int()로 바꿨는지 확인하세요.',
      ValueError: '문자열을 수로 바꾸지 못했습니다. 한 줄에 여러 값이 있다면 split()이 필요합니다.',
      IndexError: '인덱스는 0부터 시작하고 마지막은 길이보다 1 작습니다.',
      KeyError: '딕셔너리에 없는 키입니다. in 으로 먼저 확인하거나 get()을 써 보세요.',
      AttributeError: '그 자료형에 없는 메서드입니다. 철자와 변수의 자료형을 확인하세요.',
      ZeroDivisionError: '0으로 나누었습니다. 나누기 전에 0인지 확인하세요.',
      RecursionError: '함수가 자기 자신을 끝없이 부르고 있습니다. 멈추는 조건을 넣으세요.',
      UnboundLocalError: '함수 안에서 값을 넣기 전에 변수를 읽었습니다. 매개변수로 받거나 먼저 값을 넣으세요.',
      EOFError: '주어진 입력보다 input()을 더 많이 불렀습니다. 몇 줄이 들어오는지 다시 세어 보세요.',
      ModuleNotFoundError: '브라우저에 없는 모듈입니다. pygame 코드는 핑퐁 실험실에서 실행하세요.',
      AssertionError: '테스트가 기대한 결과와 실제 결과가 다릅니다.',
      Crash: '실행 도중 파이썬이 멈췄습니다. 끝없이 자기를 부르는 함수가 없는지 확인하세요.',
      long: '출력이 너무 길어 멈췄습니다. 반복이 끝나는 조건을 확인하세요.',
      time: '시간 안에 끝나지 않아 멈췄습니다. 반복이 끝나는 조건을 확인하세요.',
      stop: '멈췄습니다.',
    },
  };
})();
