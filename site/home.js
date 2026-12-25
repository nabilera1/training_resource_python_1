/* 첫 화면: 액정에서 게임 해 보기, 차시 목록 */
(() => {
  const SHOW = [['01_updown_basic', '=== 업다운 === 1~100 사이의 숫자를 7번 안에 맞히세요!\n[1~100] 남은 기회 7회 > '], ['03_baseball_basic', '=== 숫자 야구 === 서로 다른 숫자 3개를 9번 안에 맞히세요!\n[1회] 세 자리 숫자 > '], ['09_hangman', '\n힌트(뜻): 컴퓨터  /  글자 수: 8\n\n_ _ _ _ _ _ _ _   목숨: ♥♥♥♥♥♥   사용: \n알파벳 한 글자 > '], ['10_dungeon', '=== 던전 탈출 === 출구 E까지 가세요! (이동 w/a/s/d, 종료 q)\nM:몬스터 P:포션 T:보물 #:벽 ?:안개\n@ . # ? ? ? ?\n. M ? ? ? ? ?\n. ? ? ? ? ? ?\n? ? ? ? ? ? ?\n? ? ? ? ? ? ?\n? ? ? ? ? ? ?\n? ? ? ? ? ? E\nHP 30 | 골드 0 | 포션 1 | 걸음 0\n> ']];
  const list = SHOW.map(([id, text]) => ({ ...GAMES.find((g) => g.id === 'text_games/' + id), text })), pick = document.querySelector('.pick'), where = document.getElementById('where');
  let now = list[0], code = '';
  const load = async (g) => { const r = await fetch(`source/${g.id}.py`); if (!r.ok) throw new Error(r.status); return r.text(); };
  const say = (info) => {
    if (!info) { where.innerHTML = `${now.n}차시에 만드는 게임입니다. <a href="site/play.html?g=${now.id}">코드 보기</a>`; return; }
    where.innerHTML = `<code>${esc(code.split('\n')[info.line - 1].trim().replace(/\s{2,}#.*/, '').slice(0, 70))}</code><br>지금 파이썬이 ${info.line}번째 줄에서 대답을 기다립니다. <a href="site/play.html?g=${now.id}">코드 보기</a>`;
  };
  const term = makeTerm(document.getElementById('term'), { onask: say, start });
  async function start() { try { code = await load(now); } catch (_) { term.clear(); term.write('게임 코드를 불러오지 못했습니다. 새로 고침 해 주세요.', 'err'); return; } term.run(code); }
  const choose = (g) => { now = g; term.clear(); term.write(g.text); term.quick(g.quick.slice(0, 8)); say(); pick.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', list[i] === g)); };
  list.forEach((g) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = g.name; b.addEventListener('click', () => { if (!term.running) { choose(g); return; } PY.stop(); const wait = setInterval(() => { if (!term.running) { clearInterval(wait); choose(g); } }, 50); }); pick.append(b); });
  choose(now);

  const PARTS = ['텍스트 게임으로 문제 바라보기', '리스트와 반복으로 게임 만들기', '함수와 자료구조로 게임 다듬기', '클래스로 만드는 핑퐁 게임', '테스트, 프로젝트, 공유'];
  document.getElementById('parts').innerHTML = PARTS.map((name, i) => `<div class="part"><h3><span>${i + 1}부</span>${name}</h3><ol>${LESSONS.filter((l) => l.part === i + 1).map((l) => `<li><b>${l.n}</b><div><a class="name" href="${readUrl(`pages/${l.id}.md`)}">${esc(l.title)}</a><small>${esc(l.game)}</small></div><p><a href="${readUrl(`worksheets/ws${l.slug}.md`)}" aria-label="${l.n}차시 활동지">활동지</a><a href="slides/${l.slug}.pptx" aria-label="${l.n}차시 PPT 내려받기">PPT</a><a href="site/test.html?q=${String(l.n).padStart(2, '0')}-1" aria-label="${l.n}차시 코딩 테스트">문제</a></p></li>`).join('')}</ol></div>`).join('');
  document.getElementById('extra').innerHTML = GAMES.filter((g) => g.extra).map((g) => `<li><a href="site/play.html?g=${g.id}">${g.name}</a><p>${g.about}. ${g.n}차시 다음에 해 보세요.</p></li>`).join('');
})();
