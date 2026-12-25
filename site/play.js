/* 게임 실습실: 코드 칸 + 액정 + 변수 엿보기 */
(() => {
  const $ = (id) => document.getElementById(id), pick = $('pick'), where = $('where'), q = new URLSearchParams(location.search);
  let game, original = '', last = {};
  const groups = [['수업에서 만드는 게임', GAMES.filter((g) => !g.extra)], ['더 만들어 볼 게임', GAMES.filter((g) => g.extra)]];
  pick.innerHTML = groups.map(([t, list]) => `<optgroup label="${t}">${list.map((g) => `<option value="${g.id}">${g.n}차시 ${g.name}</option>`).join('')}</optgroup>`).join('') + '<option value="free">빈 코드 칸</option>';
  const run = (args) => { ed.mark(0); keep(); term.run(ed.value, args); };
  const ed = makeEditor($('code'), '파이썬 코드', () => run());
  const term = makeTerm($('term'), { start: () => run(), onstate: (on) => { $('run').disabled = $('check').disabled = pick.disabled = $('reset').disabled = on; $('stop').hidden = !on; }, onask: show });
  const keep = () => { if (game.id !== 'free' || ed.value.trim()) store.set(`code-${game.id}`, ed.value === original ? null : ed.value); };
  ed.onchange = () => { clearTimeout(ed.t); ed.t = setTimeout(keep, 400); };

  function show(info, end) {
    if (end) { ed.mark(end.line); where.textContent = end.line ? `${end.line}번째 줄에서 오류가 났습니다.` : ''; return; }
    if (!info) return;
    ed.mark(info.line);
    where.textContent = `${info.line}번째 줄에서 대답을 기다립니다.` + (info.stack.length > 1 ? ` 함수가 불린 차례: ${info.stack.join(' > ')}` : '');
    const now = {};
    // 지금 멈춘 함수의 변수를 맨 위에 보여 준다. 바로 전 물음 때와 달라진 값은 색칠한다
    const rows = info.vars.map((v, i) => [info.stack[i], v]).reverse().filter(([, v]) => v.length).map(([name, v]) => `<p class="path">${esc(name)}</p><table><thead><tr><th>변수</th><th>자료형</th><th>값</th></tr></thead><tbody>${v.map(([k, t, x]) => { const id = name + k; now[id] = x; return `<tr${id in last && last[id] !== x ? ' class="new"' : ''}><td>${esc(k)}</td><td>${esc(t)}</td><td>${esc(x)}</td></tr>`; }).join('')}</tbody></table>`);
    $('peek').outerHTML = `<div id="peek">${rows.join('') || '<p>아직 만들어진 변수가 없습니다.</p>'}</div>`;
    last = now;
  }
  async function open(id, code) {
    game = GAMES.find((g) => g.id === id) || { id: 'free', name: '빈 코드 칸', quick: [], try: [] };
    pick.value = game.id; last = {}; where.textContent = '';
    history.replaceState(null, '', game.id === 'free' ? 'play.html?g=free' : `play.html?g=${game.id}`);
    if (game.id === 'free') original = '# 여기에 코드를 쓰고 실행해 보세요\nname = input("이름은? ")\nprint(name + "님, 게임을 시작합니다!")\n';
    else { try { const r = await fetch(`../source/${game.id}.py`); if (!r.ok) throw new Error(r.status); original = await r.text(); } catch (_) { original = ''; where.textContent = '코드를 불러오지 못했습니다. 새로 고침 해 주세요.'; } }
    ed.value = code ?? store.get(`code-${game.id}`) ?? original;
    term.clear(); term.write(game.about ? `${game.name}\n${game.about}\n` : '', 'note'); term.quick(game.quick);
    $('check').hidden = !game.test;
    $('task').innerHTML = game.try.length ? `<h2>바꿔 보기</h2><ul class="plain">${game.try.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${game.n ? `<p style="margin-top:14px"><a href="${readUrl(`pages/${LESSON[game.n]}.md`)}">${game.n}차시 본문 보기</a></p>` : ''}` : '';
  }
  pick.addEventListener('change', () => { keep(); open(pick.value); });
  $('run').addEventListener('click', () => run());
  $('check').addEventListener('click', () => run(['test']));
  $('stop').addEventListener('click', () => PY.stop());
  $('reset').addEventListener('click', () => { if (ed.value !== original && !confirm('고친 코드를 지우고 처음 코드로 되돌릴까요?')) return; ed.value = original; keep(); });
  $('save').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ed.value], { type: 'text/x-python' })); a.download = (game.id === 'free' ? 'my_game' : game.id.split('/')[1]) + '.py'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  addEventListener('pagehide', keep);
  let sent = null;
  if (q.get('g') === 'free') { try { sent = sessionStorage.getItem('textgame22-send'); sessionStorage.removeItem('textgame22-send'); } catch (_) { /* 저장할 수 없는 창 */ } }
  open(q.get('g') || GAMES[0].id, sent || undefined);
})();
