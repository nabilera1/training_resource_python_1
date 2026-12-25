/* 코딩 테스트: 문제 목록, 풀이, 채점 */
(() => {
  const list = document.getElementById('list'), box = document.getElementById('exam'), done = new Set(store.get('solved', []));
  const norm = (s) => s.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').replace(/^\n+|\n+$/g, '');
  const num = (k) => `${+k.slice(0, 2)}차시 문제 ${k[3]}`;
  const START = { '21-1': 'left, right, W = map(int, input().split())\nif left > W:\n    print("왼쪽")\nelif right > W:\n    print("오른쪽")\nelse:\n    print("없음")\n' };
  let key, ed, busy = false;

  function side() {
    list.innerHTML = `<p>${done.size ? `44문제 중 ${done.size}문제 통과` : '아직 통과한 문제가 없습니다. 1차시부터 시작해 보세요.'}</p>` + LESSONS.map((l) => { const n = String(l.n).padStart(2, '0'); return `<b>${l.n}차시</b><ul>${[1, 2].map((i) => `<li><a href="?q=${n}-${i}" class="${done.has(`${n}-${i}`) ? 'done' : ''}"${key === `${n}-${i}` ? ' aria-current="page"' : ''}>${esc(TESTS[`${n}-${i}`].title)}</a></li>`).join('')}</ul>`; }).join('');
  }
  const compare = (want, got) => {
    const a = want.split('\n'), b = got.split('\n'), paint = (x, y) => x.map((l, i) => (l === y[i] ? esc(l) : `<mark>${esc(l) || '(빈 줄)'}</mark>`)).join('\n');
    return `<div class="cmp"><div><b>기대한 출력</b><pre>${paint(a, b)}</pre></div><div><b>내 출력</b><pre>${got ? paint(b, a) : '출력이 없습니다'}</pre></div></div>`;
  };
  const trouble = (r) => (r.err ? `<div class="errbox">${esc(r.err)}</div>` : '') + (PY.tips[r.kind] ? `<p>${PY.tips[r.kind]}</p>` : '');

  function open(k, push) {
    key = TESTS[k] ? k : '01-1';
    const t = TESTS[key], l = LESSONS[+key.slice(0, 2) - 1], keys = Object.keys(TESTS), next = keys[keys.indexOf(key) + 1];
    document.title = `${t.title} | 코딩 테스트`;
    if (push) history.pushState(null, '', `?q=${key}`);
    side();
    box.innerHTML = `<h2><span class="lv">${num(key)}, ${t.level}</span>${esc(t.title)}</h2><div class="doc" style="padding:12px 0 0">${marked.parse(t.body)}</div>
      ${t.examples.map(([a, b], i) => `<div class="ex"><b>예제 입력 ${i + 1}</b><b>예제 출력 ${i + 1}</b><pre>${esc(a) || '(입력 없음)'}</pre><pre>${esc(b)}</pre></div>`).join('')}
      <div id="ed" style="margin-top:22px"></div>
      <div class="bar" style="margin-top:14px"><button class="btn" id="judge" type="button">채점하기</button><button class="btn line" id="try" type="button">예제 1로 실행</button><button class="btn line" id="stop" type="button" hidden>멈추기</button><button class="text" id="reset" type="button">처음부터 다시</button></div>
      <div class="result" id="result" aria-live="polite"></div>
      <div class="pager"><a href="${readUrl(`pages/${l.id}.md`)}">${l.n}차시 본문 보기</a><a href="${readUrl(`pages/06-1-${key.slice(0, 2)}-answer.md`)}">정답과 해설</a>${next ? `<a href="?q=${next}" data-q>다음 문제: ${esc(TESTS[next].title)}</a>` : ''}</div>`;
    const $ = (id) => document.getElementById(id), out = $('result'), start = START[key] || '';
    ed = makeEditor($('ed'), `${t.title} 풀이`, () => $('judge').click());
    ed.value = store.get(`answer-${key}`) ?? start;
    const mine = key, keep = () => store.set(`answer-${mine}`, ed.value === start ? null : ed.value);
    ed.onchange = keep;
    const lock = (on) => { busy = on; $('judge').disabled = $('try').disabled = on; $('stop').hidden = !on; };
    const work = async (job) => {
      if (busy) return;
      if (!ed.value.trim()) { out.innerHTML = '<p class="say no">코드를 먼저 써 보세요.</p>'; ed.area.focus(); return; }
      lock(true); out.innerHTML = `<p class="say">${PY.warm ? '실행하고 있습니다.' : '파이썬을 켜고 있습니다. 처음 한 번은 몇 초 걸립니다.'}</p>`;
      try { await PY.boot(); await job(ed.value); } catch (_) { out.innerHTML = '<p class="say no">파이썬을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 보세요.</p>'; }
      if (key === mine) lock(false);
    };
    $('stop').addEventListener('click', () => PY.cancel());
    $('reset').addEventListener('click', () => { if (ed.value.trim() && ed.value !== start && !confirm('쓴 코드를 지우고 처음부터 다시 할까요?')) return; ed.value = start; keep(); out.replaceChildren(); });
    $('try').addEventListener('click', () => work(async (code) => { const r = await PY.judge(code, t.examples[0][0]); out.innerHTML = `<p class="say">실행 결과</p><pre>${esc(r.out.slice(0, 20000)) || '출력이 없습니다'}</pre>${r.kind ? trouble(r) : ''}`; }));
    $('judge').addEventListener('click', () => work(async (code) => {
      const all = [...t.examples.map((x) => [...x, true]), ...t.hidden], name = (i) => (i < t.examples.length ? `예제 ${i + 1}` : `숨은 테스트 ${i + 1 - t.examples.length}`);
      out.innerHTML = `<p class="say">채점하고 있습니다.</p><ol class="cases">${all.map((_, i) => `<li>${name(i)}</li>`).join('')}</ol><div></div>`;
      const items = out.querySelectorAll('.cases li'), why = out.lastChild;
      let ok = 0, told = false;
      for (let i = 0; i < all.length; i++) {
        const [input, want] = all[i], r = await PY.judge(code, input), got = norm(r.out), pass = !r.kind && got === norm(want);
        items[i].className = pass ? 'ok' : 'bad'; items[i].append(pass ? ' 통과' : r.kind === 'time' ? ' 시간 초과' : r.kind === 'stop' ? ' 멈춤' : r.kind ? ' 오류' : ' 틀림');
        if (pass) { ok++; continue; }
        if (!told) {                         // 처음 틀린 것 하나만 자세히 보여 준다
          told = true;
          why.innerHTML = `<h3>${name(i)}부터 살펴보세요</h3>${input ? `<b>넣은 입력</b><pre>${esc(input.slice(0, 400))}</pre>` : ''}` + (r.kind ? trouble(r) : compare(norm(want), got) + (/input\(\s*[rf]?["']/.test(code) ? '<p>input() 안의 안내 문구도 출력으로 채점됩니다. 괄호 안을 비워 보세요.</p>' : got.replace(/\s/g, '') === norm(want).replace(/\s/g, '') ? '<p>내용은 맞고 띄어쓰기나 줄 바꿈만 다릅니다.</p>' : ''));
        }
        if (['time', 'stop', 'Crash'].includes(r.kind)) break;
      }
      const say = out.querySelector('.say'), all_ok = ok === all.length;
      say.className = `say ${all_ok ? 'yes' : 'no'}`; say.textContent = all_ok ? `통과! 테스트 ${all.length}개를 모두 맞혔습니다.` : `테스트 ${all.length}개 중 ${ok}개를 통과했습니다.`;
      if (all_ok) { done.add(mine); store.set('solved', [...done]); side(); }
    }));
  }
  document.addEventListener('click', (e) => { const a = e.target.closest('#list a, a[data-q]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (busy) PY.cancel(); busy = false; open(new URL(a.href).searchParams.get('q'), true); document.getElementById('exam').scrollIntoView(); });
  addEventListener('popstate', () => open(new URLSearchParams(location.search).get('q')));
  open(new URLSearchParams(location.search).get('q'));
  const cur = list.querySelector('[aria-current]'); if (cur) list.scrollTop = Math.max(0, cur.offsetTop - list.clientHeight / 2);
})();
