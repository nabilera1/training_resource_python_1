/* 모든 화면이 함께 쓰는 머리글, 발 글, 밝기 단추, 코드 칸 */
const REPO = 'https://github.com/nabilera1/training_resource_python_1', KEY = 'textgame22', ROOT = document.body.dataset.root || '';
const readUrl = (p) => `${ROOT}site/read.html?p=${p}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k, d = null) { try { return JSON.parse(localStorage.getItem(`${KEY}-${k}`)) ?? d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(`${KEY}-${k}`, JSON.stringify(v)); } catch (_) { /* 저장할 수 없는 창 */ } } };

(() => {
  const here = document.body.dataset.page, nav = [['lessons', 'index.html#lessons', '22차시'], ['play', 'site/play.html', '게임 실습실'], ['pong', 'site/pong.html', '핑퐁 실험실'], ['test', 'site/test.html', '코딩 테스트'], ['teacher', 'index.html#teacher', '교사 자료']];
  document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">본문으로</a><header class="top"><div class="wrap"><a class="brand" href="${ROOT}index.html">텍스트 게임 파이썬</a><button type="button" class="menu" aria-expanded="false">메뉴</button><nav aria-label="주요 메뉴">${nav.map(([k, u, t]) => `<a href="${ROOT}${u}"${k === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><button type="button" class="mode"></button></div></header>`);
  document.body.insertAdjacentHTML('beforeend', `<footer class="foot"><div class="wrap"><h2>저자 연락처</h2><p>김동균(<a href="mailto:nabilera1@naver.com">nabilera1@naver.com</a>)<br>웹사이트 : <a href="https://teacher.wikidocs.net/">teacher.wikidocs.net</a><br>블로그 : <a href="https://blog.naver.com/nabilera1">blog.naver.com/nabilera1</a><br>깃허브 : <a href="${REPO}">training_resource_python_1</a></p></div></footer>`);
  const menu = document.querySelector('.menu'), bar = document.querySelector('.top nav'), mode = document.querySelector('.mode'), html = document.documentElement;
  menu.addEventListener('click', () => { const on = bar.classList.toggle('open'); menu.setAttribute('aria-expanded', on); });
  bar.addEventListener('click', () => { bar.classList.remove('open'); menu.setAttribute('aria-expanded', false); });
  const label = () => { mode.textContent = html.dataset.theme === 'dark' ? '밝은 화면' : '어두운 화면'; };
  label();
  mode.addEventListener('click', () => { html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(`${KEY}-theme`, html.dataset.theme); } catch (_) { /* 저장할 수 없는 창 */ } label(); });
})();

/* 줄 번호와 색이 있는 코드 칸 */
function makeEditor(box, name, onRun) {
  box.classList.add('ed');
  box.innerHTML = `<div class="in"><div class="no" aria-hidden="true"></div><div class="cell"><div class="now"></div><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="${name}. 탭 키는 들여쓰기이며, Esc를 누른 뒤 탭을 누르면 다음 칸으로 갑니다."></textarea></div></div>`;
  const area = box.querySelector('textarea'), pre = box.querySelector('pre'), no = box.querySelector('.no'), now = box.querySelector('.now');
  let line = 0, leave = false;
  const paint = () => {
    pre.innerHTML = hljs.highlight(area.value + '\n', { language: 'python' }).value;
    no.innerHTML = Array.from({ length: area.value.split('\n').length }, (_, i) => (i + 1 === line ? `<mark>${i + 1}</mark>` : i + 1)).join('\n');
    now.style.display = line ? 'block' : 'none'; now.style.top = 10 + (line - 1) * 24 + 'px';
  };
  const ed = {
    area, onchange: null,
    get value() { return area.value; },
    set value(t) { area.value = t; line = 0; paint(); box.scrollTo(0, 0); },
    // 그 줄을 색칠하고 보이는 곳으로 옮긴다
    mark(n) { line = n || 0; paint(); if (n) { const y = (n - 1) * 24; if (y < box.scrollTop + 24 || y > box.scrollTop + box.clientHeight - 90) box.scrollTop = y - box.clientHeight / 2; } },
  };
  area.addEventListener('input', () => { line = 0; paint(); ed.onchange?.(); });
  area.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { leave = true; return; }
    if (e.isComposing) return;
    const from = area.selectionStart, to = area.selectionEnd, start = area.value.lastIndexOf('\n', from - 1) + 1, text = area.value.slice(start, from);
    const put = (t, a = from) => { e.preventDefault(); area.setRangeText(t, a, to, 'end'); area.dispatchEvent(new Event('input')); };
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun?.(); }
    else if (e.key === 'Tab' && !leave) {
      if (area.value.slice(from, to).includes('\n') || e.shiftKey) {        // 여러 줄 들여쓰기와 내어쓰기
        e.preventDefault();
        const part = area.value.slice(start, to), next = e.shiftKey ? part.replace(/^ {1,4}/gm, '') : part.replace(/^(?=.)/gm, '    ');
        area.setRangeText(next, start, to, from === to ? 'end' : 'select'); area.dispatchEvent(new Event('input'));
      } else put('    ');
    } else if (e.key === 'Enter') put('\n' + text.match(/^ */)[0] + (/:\s*(#.*)?$/.test(text) ? '    ' : ''));
    else if (e.key === 'Backspace' && from === to && /^( {4})+$/.test(text)) put('', from - 4);
    leave = false;
  });
  paint();
  return ed;
}
