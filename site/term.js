/* 액정 터미널. 파이썬 코드를 실행하고 input()에 답한다 */
function makeTerm(box, opt = {}) {
  box.innerHTML = `<div class="term"><div class="scr" tabindex="0" role="log" aria-label="게임 화면"></div><form><input aria-label="게임에 답하기" autocomplete="off" autocapitalize="off" spellcheck="false" disabled><button disabled>입력</button></form></div><div class="keys"></div>`;
  const scr = box.querySelector('.scr'), form = box.querySelector('form'), inp = form.querySelector('input'), send = form.querySelector('button'), keys = box.querySelector('.keys');
  let running = false, waiting = false, tail = null;
  const down = () => { scr.scrollTop = scr.scrollHeight; };
  const write = (text, cls) => {
    if (!cls) { if (!tail) { tail = document.createTextNode(''); scr.append(tail); } tail.appendData(text); } else { const s = document.createElement('span'); s.className = cls; s.textContent = text; scr.append(s); tail = null; }
    if (scr.textContent.length > 60000) while (scr.childNodes.length > 40) scr.firstChild.remove();
    down();
  };
  const ready = (on) => { waiting = on; inp.disabled = !on; send.disabled = !on && (running || !opt.start); send.textContent = running || !opt.start ? '입력' : '시작하기'; keys.querySelectorAll('button').forEach((b) => { b.disabled = !on; }); inp.placeholder = on ? '여기에 답을 쓰고 Enter' : running ? '컴퓨터가 움직이는 중' : opt.start ? '시작하기를 누르면 게임이 켜집니다' : ''; };
  const answer = (t) => { if (!waiting) return; ready(false); write(t || ' ', 'me'); write('\n'); inp.value = ''; opt.onask?.(null); PY.answer(t); };
  form.addEventListener('submit', (e) => { e.preventDefault(); if (waiting) answer(inp.value); else if (!running) opt.start?.(); });
  const t = {
    write, get running() { return running; }, clear() { scr.replaceChildren(); tail = null; },
    quick(list) { keys.replaceChildren(...list.map((x) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.disabled = !waiting; b.addEventListener('click', () => answer(x)); return b; })); },
    async run(code, args = [], focus = true) {
      if (running) return;
      running = true; t.clear(); ready(false); opt.onstate?.(true); opt.onask?.(null);
      write(PY.warm ? '' : '파이썬을 켜고 있습니다. 처음 한 번은 몇 초 걸립니다.\n', 'note');
      const done = (r) => {
        running = false; ready(false); opt.onstate?.(false); opt.onask?.(null, r);
        const tip = PY.tips[r.kind];
        if (r.kind === 'ok') write('\n[프로그램이 끝났습니다]', 'note'); else if (r.err) write(`${r.err}${tip ? `\n\n${tip}` : ''}`, 'err'); else write(`\n[${tip || '멈췄습니다.'}]`, 'note');
      };
      try { await PY.boot(); } catch (_) { t.clear(); write('파이썬을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.', 'err'); running = false; ready(false); opt.onstate?.(false); return; }
      t.clear();
      await PY.play(code, args, { out: (d) => write(d.text), end: done, ask: (info) => { ready(true); opt.onask?.(info); if (focus && !matchMedia('(pointer:coarse)').matches) inp.focus({ preventScroll: true }); down(); } });
    },
  };
  ready(false);
  return t;
}
