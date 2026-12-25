/* 저장소의 md 원고를 읽어 보여 주는 화면. 원고를 고쳐 올리면 함께 바뀐다 */
(async () => {
  const ask = new URLSearchParams(location.search).get('p') || '', path = /^(pages|worksheets|teacher)\/[\w-]+\.md$/.test(ask) ? ask : 'pages/00-intro.md';
  const [dir, file] = path.split('/'), doc = document.getElementById('main'), side = document.getElementById('side');
  const get = async (p) => { const r = await fetch('../' + p); if (!r.ok) throw new Error(r.status); return r.text(); };
  // 0~100 의 물결표가 취소선이 되지 않게, ~~ 두 개일 때만 취소선으로 읽는다
  marked.use({ tokenizer: { del(src) { const m = /^~~(?=\S)([\s\S]*?\S)~~/.exec(src); return m ? { type: 'del', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) } : undefined; } } });
  let toc = [], text;
  try { toc = [...(await get('TOC.md')).matchAll(/^( *)- \[(.*?)\]\((.*?)\)$/gm)].map((m) => ({ d: m[1].length / 2, t: m[2], p: m[3] })); } catch (_) { /* 목차가 없어도 본문은 보여 준다 */ }
  const no = (path.match(/^pages\/0[1-5]-(\d\d)-/) || path.match(/06-1-(\d\d)-answer/) || path.match(/worksheets\/ws(\d\d)-/) || [])[1], lesson = no && LESSONS[no - 1];
  const here = dir === 'pages' && !/06-1-\d/.test(path) ? path : lesson ? `pages/${lesson.id}.md` : '';
  let html = '', open = false;
  toc.forEach((x) => { if (x.d > 1) return; if (x.d === 0) { html += `${open ? '</ul></li>' : ''}<li><a href="${readUrl(x.p)}"${x.p === here ? ' aria-current="page"' : ''}>${esc(x.t.replace(/^\d\d\. /, ''))}</a><ul>`; open = true; } else html += `<li><a href="${readUrl(x.p)}"${x.p === here ? ' aria-current="page"' : ''}>${esc(x.t.replace(/^0\d-/, '').replace(/^0(?=\d차시)/, ''))}</a></li>`; });
  side.innerHTML = `<ul>${html}${open ? '</ul></li>' : ''}</ul>`;
  const cur = side.querySelector('[aria-current]'); if (cur) side.scrollTop = Math.max(0, cur.offsetTop - 200);
  try { text = await get(path); } catch (_) { doc.innerHTML = `<h1>원고를 불러오지 못했습니다</h1><p><a href="${REPO}/blob/main/${path}">깃허브에서 보기</a></p>`; return; }
  const entry = toc.find((x) => x.p === path), h1 = text.match(/^# (.*)$/m);
  let title = entry ? entry.t : h1 ? h1[1] : file, small = '';
  if (h1) text = text.replace(/^# .*\n+/m, '');
  const m = title.match(/^(\d+차시)\. (.*)/) || title.match(/^(\d\d(?:-\d)?(?:-\d\d)?)\. (.*)/) || title.match(/^(\d+차시 학생 활동지) · (.*)/);
  if (m) { title = m[2]; small = /차시/.test(m[1]) ? m[1].replace(/^0/, '') : ''; }
  document.title = `${title} | 텍스트 게임 파이썬`;
  const tabs = lesson ? [[`pages/${lesson.id}.md`, '본문'], [`worksheets/ws${lesson.slug}.md`, '활동지'], [`pages/06-1-${no}-answer.md`, '정답과 해설']] : [];
  doc.innerHTML = `<h1>${small ? `<small>${small}</small>` : ''}${esc(title)}</h1>${tabs.length || dir === 'worksheets' ? `<nav class="tabs" aria-label="이 차시의 자료">${tabs.map(([p, t]) => `<a href="${readUrl(p)}"${p === path ? ' aria-current="page"' : ''}>${t}</a>`).join('')}${lesson ? `<a href="test.html?q=${no}-1">코딩 테스트</a><a href="../slides/${lesson.slug}.pptx">PPT 내려받기</a>` : ''}<button type="button" onclick="print()">인쇄하기</button></nav>` : ''}${marked.parse(text)}`;

  // 깃허브 주소와 상대 주소를 사이트 안의 주소로 바꾼다
  const inside = (p) => { const g = p.match(/^source\/((?:text|extra)_games\/\w+)\.py$/); return g ? `play.html?g=${g[1]}` : /^(pages|worksheets|teacher)\/[\w-]+\.md$/.test(p) ? readUrl(p) : null; };
  const abs = (u) => { const out = [dir]; u.split('/').forEach((x) => { if (x === '..') out.pop(); else if (x !== '.') out.push(x); }); return out.join('/'); };
  doc.querySelectorAll('img').forEach((i) => { const u = i.getAttribute('src'); if (!/^https?:/.test(u)) i.src = '../' + abs(u); i.loading = 'lazy'; });
  doc.querySelectorAll('a').forEach((a) => {
    const u = a.getAttribute('href') || '';
    if (a.closest('.tabs') || /^(#|mailto:)/.test(u)) return;
    if (u.startsWith(`${REPO}/blob/main/`)) { const p = inside(u.slice(REPO.length + 11)); if (p) { a.href = p; if (/ 보기$/.test(a.textContent)) a.textContent = a.textContent.replace(/ 보기$/, p.startsWith('play') ? ' 실습실에서 열기' : ' 보기').replace('GitHub에서 보기', '바로 보기'); } } else if (u.startsWith(`${REPO}/raw/main/`)) a.href = '../' + u.slice(REPO.length + 10); else if (!/^https?:/.test(u)) { const p = abs(u); a.href = inside(p) || '../' + p; }
  });
  doc.querySelectorAll('table').forEach((t) => { const w = document.createElement('div'); w.className = 'scroll'; t.replaceWith(w); w.append(t); });
  doc.querySelectorAll('pre code').forEach((c) => {
    const lang = (c.className.match(/language-(\w+)/) || [])[1], code = c.textContent, w = document.createElement('div'), acts = document.createElement('div'), pre = document.createElement('pre');
    if (lang === 'python' || lang === 'bash') { try { c.innerHTML = hljs.highlight(code, { language: lang }).value; } catch (_) { /* 색 없이 보여 준다 */ } }
    w.className = 'code'; acts.className = 'acts';
    const add = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => f(b)); acts.append(b); };
    if (lang === 'python' && !/pygame|self\.rect|\.\.\.$/m.test(code)) add('실습실에서 열기', () => { try { sessionStorage.setItem('textgame22-send', code); } catch (_) { /* 저장할 수 없는 창 */ } location.href = 'play.html?g=free'; });
    if (lang && lang !== 'text') add('복사', async (b) => { try { await navigator.clipboard.writeText(code); b.textContent = '복사했습니다'; } catch (_) { b.textContent = '직접 골라 복사하세요'; } setTimeout(() => { b.textContent = '복사'; }, 1500); });
    c.parentNode.replaceWith(w); pre.append(c); w.append(pre); if (acts.children.length) w.append(acts);
  });
  if (dir === 'pages' && toc.length) {
    const flat = toc.filter((x) => /06-1-\d/.test(path) ? /06-1-\d/.test(x.p) : x.d < 2), k = flat.findIndex((x) => x.p === path), p = flat[k - 1], n = flat[k + 1];
    doc.insertAdjacentHTML('beforeend', `<nav class="pager" aria-label="앞뒤 글">${p ? `<a href="${readUrl(p.p)}">이전<br>${esc(p.t)}</a>` : ''}${n ? `<a href="${readUrl(n.p)}">다음<br>${esc(n.t)}</a>` : ''}</nav>`);
  }

  // 차시 본문의 확인 퀴즈를 눌러서 풀 수 있게 바꾼다. 답과 해설은 정답 원고에서 읽는다
  if (dir === 'pages' && lesson && !/06-1/.test(path)) {
    let key; try { key = await get(`pages/06-1-${no}-answer.md`); } catch (_) { return; }
    const answers = [...key.matchAll(/^\*\*Q(\d)\.\*\*[\s\S]*?> \*\*정답: (.)[\s\S]*?\*\* *\n((?:>.*\n?)*)/gm)].map((x) => [x[2], x[3].replace(/^> ?/gm, '').trim()]);
    const qs = [...doc.querySelectorAll('p')].filter((x) => /^Q\d\./.test(x.textContent));
    if (qs.length !== answers.length) return;
    qs.forEach((q, i) => {
      let ul = q.nextElementSibling; while (ul && ul.tagName !== 'UL') ul = ul.nextElementSibling;
      const box = document.createElement('ul'), why = document.createElement('p'); box.className = 'quiz'; why.className = 'why'; why.setAttribute('aria-live', 'polite');
      [...ul.children].forEach((li) => { const b = document.createElement('button'), row = document.createElement('li'); b.type = 'button'; b.innerHTML = li.innerHTML; row.append(b); box.append(row);
        b.addEventListener('click', () => { const right = b.textContent.trim()[0] === answers[i][0]; b.className = right ? 'ok' : 'bad'; b.disabled = true; if (right) { box.querySelectorAll('button').forEach((x) => { x.disabled = true; }); why.innerHTML = `맞았습니다. ${marked.parseInline(answers[i][1])}`; } else why.textContent = '다시 생각해 보세요.'; }); });
      ul.replaceWith(box); box.after(why);
    });
  }
})();
