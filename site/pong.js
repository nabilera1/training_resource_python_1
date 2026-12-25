/* 원리 실험: source/pingpong 의 ball.py, paddle.py 와 같은 규칙으로 움직인다 */
(() => {
  const $ = (id) => document.getElementById(id), cv = $('court'), g = cv.getContext('2d'), W = 800, H = 500, M = 30;
  const S = [['BALL_SPEED', '공의 빠르기', 1, 45, 6], ['BALL_SIZE', '공의 크기', 6, 60, 16], ['PADDLE_HEIGHT', '패들의 길이', 30, 260, 90], ['PADDLE_WIDTH', '패들의 두께', 4, 60, 14], ['PADDLE_SPEED', '패들의 빠르기', 1, 20, 7]];
  const v = Object.fromEntries(S.map((s) => [s[0], s[4]]));
  $('sl').innerHTML = S.map(([k, t, a, b, d]) => `<label>${t} <output>${d}</output><br><code>${k}</code><input type="range" min="${a}" max="${b}" value="${d}" data-k="${k}"></label>`).join('');
  let ball, L, R, score, on = false, hit = '', keys = {}, drag = null, last = 0, log = [];
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
  const serve = (d) => { ball = { x: W / 2 - Math.floor(v.BALL_SIZE / 2), y: H / 2 - Math.floor(v.BALL_SIZE / 2), vx: v.BALL_SPEED * d, vy: v.BALL_SPEED * (Math.random() < 0.5 ? -1 : 1) }; };
  const reset = () => { L = (H - v.PADDLE_HEIGHT) / 2; R = L; score = [0, 0]; serve(1); log = []; };
  const over = (px, py) => ball.x < px + v.PADDLE_WIDTH && ball.x + v.BALL_SIZE > px && ball.y < py + v.PADDLE_HEIGHT && ball.y + v.BALL_SIZE > py;
  function step() {
    const top = H - v.PADDLE_HEIGHT, half = v.PADDLE_HEIGHT / 2, s = v.PADDLE_SPEED;
    if (drag !== null) L += clamp(drag - half - L, -s, s); else L += (keys.s ? s : 0) - (keys.w ? s : 0);
    const want = ball.vx > 0 ? ball.y + v.BALL_SIZE / 2 : H / 2, d = want - (R + half); if (Math.abs(d) > 10) R += clamp(d, -s, s);
    L = clamp(L, 0, top); R = clamp(R, 0, top); hit = '';
    const x0 = ball.x, y0 = ball.y;
    ball.x += ball.vx; ball.y += ball.vy;
    log = [`rect.x = ${x0} + (${ball.vx}) = ${ball.x}`, `rect.y = ${y0} + (${ball.vy}) = ${ball.y}`];
    if (ball.y <= 0) { ball.y = 0; ball.vy *= -1; log.push(`위쪽 벽: vy *= -1  →  ${ball.vy}`); } else if (ball.y + v.BALL_SIZE >= H) { ball.y = H - v.BALL_SIZE; ball.vy *= -1; log.push(`아래쪽 벽: vy *= -1  →  ${ball.vy}`); }
    const rx = W - M - v.PADDLE_WIDTH;
    [[M, L], [rx, R]].forEach(([px, py], i) => { if (!over(px, py)) return; ball.vx *= -1; ball.x = ball.vx > 0 ? px + v.PADDLE_WIDTH : px - v.BALL_SIZE; hit = i ? 'R' : 'L'; log.push(`${i ? '오른쪽' : '왼쪽'} 패들과 충돌: vx *= -1  →  ${ball.vx}`); });
    // 한 프레임에 패들을 통째로 뛰어넘었는지 살펴본다
    const jump = (px, py) => !hit && ((x0 >= px + v.PADDLE_WIDTH && ball.x + v.BALL_SIZE <= px) || (x0 + v.BALL_SIZE <= px && ball.x >= px + v.PADDLE_WIDTH)) && ball.y < py + v.PADDLE_HEIGHT && ball.y + v.BALL_SIZE > py;
    if (jump(M, L) || jump(rx, R)) { log.push('패들을 뛰어넘었습니다! 충돌 검사에 걸리지 않았습니다.'); if (on) toggle(false); }
    if (ball.x + v.BALL_SIZE < 0) { score[1]++; serve(1); log.push('왼쪽으로 나감: 오른쪽 +1점'); } else if (ball.x > W) { score[0]++; serve(-1); log.push('오른쪽으로 나감: 왼쪽 +1점'); }
  }
  function draw() {
    const see = $('see').checked, rx = W - M - v.PADDLE_WIDTH;
    g.fillStyle = '#121218'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a5a6e'; for (let y = 0; y < H; y += 28) g.fillRect(W / 2 - 1.5, y, 3, 16);
    g.fillStyle = '#f0f0f0'; g.font = '700 44px Galmuri11, sans-serif'; g.textAlign = 'center'; g.fillText(score[0], W / 4, 60); g.fillText(score[1], W * 0.75, 60);
    g.fillStyle = '#50b4ff'; g.fillRect(M, L, v.PADDLE_WIDTH, v.PADDLE_HEIGHT); g.fillStyle = '#ff8c5a'; g.fillRect(rx, R, v.PADDLE_WIDTH, v.PADDLE_HEIGHT);
    const r = v.BALL_SIZE / 2, cx = ball.x + r, cy = ball.y + r;
    g.fillStyle = '#ffe650'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    if (see) {
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(ball.x, ball.y, v.BALL_SIZE, v.BALL_SIZE); g.strokeRect(M, L, v.PADDLE_WIDTH, v.PADDLE_HEIGHT); g.strokeRect(rx, R, v.PADDLE_WIDTH, v.PADDLE_HEIGHT);
      const k = 60 / Math.max(6, v.BALL_SPEED), ex = cx + ball.vx * k, ey = cy + ball.vy * k;
      const line = (x, y, c) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke(); };
      line(ex, cy, '#ff8c5a'); line(cx, ey, '#50b4ff'); line(ex, ey, '#fff');
      g.font = '600 17px sans-serif'; g.textAlign = ball.vx > 0 ? 'left' : 'right'; g.fillStyle = '#ff8c5a'; g.fillText('vx', ex + Math.sign(ball.vx) * 6, cy + 6); g.textAlign = 'center'; g.fillStyle = '#50b4ff'; g.fillText('vy', cx, ey + (ball.vy > 0 ? 20 : -8));
    }
    $('calc').textContent = (log.length ? log : ['시작을 누르면 매 프레임의 계산이 나옵니다', '위치 = 위치 + 속도']).concat(['', '']).slice(0, 4).join('\n');
  }
  function tip() {
    const limit = v.PADDLE_WIDTH + v.BALL_SIZE;
    $('tip').textContent = v.BALL_SPEED >= limit ? `공이 한 프레임에 ${v.BALL_SPEED}칸을 가는데, 패들 두께와 공 크기를 더해도 ${limit}칸입니다. 공이 패들을 건너뛸 수 있습니다. 한 번에 갈 거리를 여러 번으로 나누어 검사하면 막을 수 있습니다.` : v.PADDLE_SPEED < v.BALL_SPEED * 0.6 ? '패들이 공보다 많이 느려서 컴퓨터도 자주 놓칩니다. AI 패들의 난이도는 이 비율로 조절합니다.' : `공 빠르기를 ${limit} 이상으로 올리면 공이 패들을 통과하는 현상을 볼 수 있습니다. 왜 그럴까요?`;
  }
  const loop = (t) => { if (!on) return; if (t - last >= 15.5) { last = t; step(); draw(); } requestAnimationFrame(loop); };
  function toggle(x) { on = x; $('go').textContent = on ? '잠시 멈춤' : '시작'; if (on) requestAnimationFrame(loop); }
  $('go').addEventListener('click', () => { toggle(!on); cv.focus({ preventScroll: true }); });
  $('one').addEventListener('click', () => { toggle(false); step(); draw(); });
  $('see').addEventListener('change', draw);
  $('sl').addEventListener('input', (e) => {
    const k = e.target.dataset.k; v[k] = +e.target.value; e.target.parentNode.querySelector('output').textContent = v[k];
    if (k === 'BALL_SPEED') { ball.vx = Math.sign(ball.vx) * v[k]; ball.vy = Math.sign(ball.vy) * v[k]; }
    L = clamp(L, 0, H - v.PADDLE_HEIGHT); R = clamp(R, 0, H - v.PADDLE_HEIGHT); ball.y = clamp(ball.y, 0, H - v.BALL_SIZE); tip(); draw();
  });
  const key = (down) => (e) => { const k = { KeyW: 'w', KeyS: 's', ArrowUp: 'w', ArrowDown: 's' }[e.code]; if (!k) return; keys[k] = down; e.preventDefault(); };
  cv.addEventListener('keydown', key(true)); cv.addEventListener('keyup', key(false)); cv.addEventListener('blur', () => { keys = {}; });
  const at = (e) => { const b = cv.getBoundingClientRect(); drag = (e.clientY - b.top) / b.height * H; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); at(e); }); cv.addEventListener('pointermove', (e) => { if (drag !== null) at(e); }); ['pointerup', 'pointercancel'].forEach((x) => cv.addEventListener(x, () => { drag = null; }));
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) toggle(false); });
  $('copy').addEventListener('click', () => window.usePong?.(v));
  reset(); tip(); draw(); document.fonts?.load('700 44px Galmuri11').then(draw, () => {});
})();
