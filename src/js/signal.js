// 聯絡區的電波玩具「平台上的天線」。calm 由 main.js 提供
//
// 圖形是 CL 標誌（座標規則見 /logo/），viewBox 3.3 -49.2 408.9 408.9。
// 每按一次：粉色天線壓進平台蓄力再彈起，波前以天線頂端為圓心往外擴張，朝 5:2 軸線的方向散開；連按波數越多、張得越開、傳得越遠。
// 每 10 次：電波先往天線收攏，再沿天線的兩條斜邊射出一道越來越寬的光束，大波前掃出畫面；C 轉一整圈、計數器反白。
// 50～450 宇宙回話：波前反方向收回來被 C 接住，標誌一震，台詞才出現。
// 每 100 次（充能）：接住訊號的瞬間，衝擊波從 C 掃過整個畫面，天線頂端多亮一道訊號弧（4 道滿格）。
// 第 500 次宇宙給出回答：一首歌（Never Gonna Give You Up，訪客自己點開，新分頁）；
//   同時聯絡區整塊由下往上換成深梅紫底、標誌反白，之後天線自己持續發送訊號——不會再變回去。
{
  const sigBtn = document.querySelector('.signal-btn');
  const box = sigBtn.closest('.contact');
  const sig = box.querySelector('.signal');
  const ring = sig.querySelector('.ring');
  const wedge = sig.querySelector('.wedge');
  const count = box.querySelector('.signal-count');
  const reply = box.querySelector('.signal-reply');
  // 顏色讀 CSS 色票，不寫死
  const css = getComputedStyle(document.documentElement);
  const [PINK, PLUM, INK, PAPER] = ['--marker', '--signal', '--ink', '--paper'].map((name) => css.getPropertyValue(name).trim());
  let pal = [PINK, PLUM, INK];          // 回答之後換成 [PINK, PAPER, INK]（深梅紫底上看得見）
  let presses = 0, combo = 0, last = 0, spin = null;

  // 標誌幾何（viewBox 座標）
  const VB = sig.viewBox.baseVal;
  const CENTER = [200, 190];                  // C 的圓心
  const TIP = [297.9, -12.9];                 // 楔形上端面的中點：電波從這裡出發
  const AXIS = [2 / Math.sqrt(29), -5 / Math.sqrt(29)];   // 軸線 5:2，往右上
  const HEAD = Math.atan2(AXIS[1], AXIS[0]);  // 軸線的角度

  // 電波層：在聯絡區的底色之上、文字之下，電波掃過時字都看得見。
  // 往上多延伸一個畫面，下緣貼齊聯絡區並裁切，所以不會撐大頁面
  const back = document.createElement('div');
  back.className = 'wave-layer';
  back.setAttribute('aria-hidden', 'true');
  box.prepend(back);
  // 衝擊波層：固定在視窗上，蓋過整個畫面
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  // viewBox 座標 → 視窗座標；k：1 個 viewBox 單位等於幾 px
  const toViewport = ([ux, uy]) => {
    const r = sig.getBoundingClientRect();
    const k = r.width / VB.width;
    return { x: r.left + (ux - VB.x) * k, y: r.top + (uy - VB.y) * k, k };
  };

  // 電波：全部畫在一張和視窗一樣大的 canvas 上，沒有電波時移除。長度單位是 viewBox 座標
  //   波前 { from, to 半徑, w 粗細, half 半張角（度）, color, t0 開始時間, dur }
  //   光束 { beam: true, color, t0, dur, w 起點的寬 }
  const BEAM = 70;                            // 主光束起點的寬，FLARE 以它為準
  const FLARE = 0.12;                         // 光束每前進 1 單位，單邊變寬多少（天線兩條斜邊的張開程度）
  const out = (p) => 1 - (1 - p) ** 2.4;
  let waves = [], pad = null;

  // 光束：先射到底，再往中線收細。p 是進度 0～1
  const drawBeam = (c, v, p, k) => {
    const far = Math.hypot(innerWidth, innerHeight) * out(Math.min(p / 0.4, 1));
    const thin = p < 0.4 ? 1 : (1 - (p - 0.4) / 0.6) ** 2;
    const start = -60 * k;                    // 起點藏在天線後面，接縫才看不出來
    const flare = FLARE * thin * v.w / BEAM;
    const near = v.w / 2 * k * thin + start * flare;
    const wide = near + (far - start) * flare;
    c.save();
    c.rotate(HEAD);
    c.fillStyle = v.color;
    c.beginPath();
    c.moveTo(start, -near);
    c.lineTo(far, -wide);
    c.lineTo(far, wide);
    c.lineTo(start, near);
    c.fill();
    c.restore();
  };

  // 波前：一段圓弧。往外的不淡出，越遠越細直到消失；往內的從細變粗
  const drawFront = (c, v, p, k) => {
    const inward = v.to < v.from;
    const radius = v.from + (v.to - v.from) * (inward ? p ** 1.8 : out(p));
    const width = v.w * (inward ? Math.min(1, p * 3) : 1 - p ** 3);
    const half = v.half * Math.PI / 180;
    c.strokeStyle = v.color;
    c.lineWidth = Math.max(0.01, width * k);
    c.beginPath();
    c.arc(0, 0, Math.max(0, radius * k), HEAD - half, HEAD + half);
    c.stroke();
  };

  const paint = () => {
    const now = performance.now();
    waves = waves.filter((v) => now < v.t0 + v.dur);
    if (!waves.length) { pad.remove(); pad = null; return; }
    requestAnimationFrame(paint);
    const c = pad.getContext('2d');
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(innerWidth * ratio), H = Math.round(innerHeight * ratio);
    if (pad.width !== W || pad.height !== H) {   // 剛建立，或視窗大小變了
      pad.width = W;
      pad.height = H;
      Object.assign(pad.style, { width: `${innerWidth}px`, height: `${innerHeight}px` });
    }
    const b = back.getBoundingClientRect();
    pad.style.transform = `translate(${-b.left}px, ${-b.top}px)`;
    const { x, y, k } = toViewport(TIP);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, pad.width, pad.height);
    c.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
    waves.forEach((v) => {
      const p = (now - v.t0) / v.dur;
      if (p >= 0) (v.beam ? drawBeam : drawFront)(c, v, p, k);
    });
  };
  const wave = (...list) => {
    const now = performance.now();
    waves.push(...list.map(({ delay = 0, ...v }) => ({ ...v, t0: now + delay })));
    if (pad) return;
    pad = document.createElement('canvas');
    back.appendChild(pad);
    requestAnimationFrame(paint);
  };

  // 發射：粗的玫瑰粉波前，每道後面跟一條細線。粗的只用玫瑰粉，黑字壓在上面才讀得到
  // amount 幾道、reach 傳多遠、half 半張角、w 粗細
  const emit = (amount, reach, half, delay = 0, w = 20) => {
    const dur = 900 + reach * 0.35;
    for (let i = 0; i < amount; i += 1) {
      const t = delay + i * 130, to = reach * (1 - i * 0.1);
      wave({ from: 14, to, w, half, color: pal[0], delay: t, dur },
        { from: 14, to: to * 0.86, w: 4, half: half * 0.8, color: pal[1], delay: t + 60, dur });
    }
  };

  // 接收：波前從遠處收回天線頂端，回傳最後一道到達的時間（ms）
  const receive = (amount) => {
    for (let i = 0; i < amount; i += 1) {
      wave({ from: 620, to: 8, w: i % 2 ? 6 : 18, half: 46, color: pal[i % 2], delay: i * 120, dur: 800 });
    }
    return 800 + (amount - 1) * 120;
  };

  // 衝擊波（每 100 次）：三道粗圓環從 C 的圓心掃過整個畫面
  // 畫在一張和視窗一樣大的 canvas 上。圓環直徑是螢幕對角線的兩倍，若做成元素再縮放，
  // 手機（3 倍螢幕）每道要配置約 100 MB 的貼圖，三道同時出現就會卡住
  const shockwave = (delay, amount = 3) => {
    const { x, y } = toViewport(CENTER);
    const W = innerWidth, H = innerHeight;
    const d = 2 * Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
    const ratio = Math.min(devicePixelRatio || 1, 2);   // 粗圓環不需要 3 倍解析度
    const cv = document.createElement('canvas');
    cv.className = 'fx';
    cv.width = Math.round(W * ratio);
    cv.height = Math.round(H * ratio);
    Object.assign(cv.style, { left: 0, top: 0, width: `${W}px`, height: `${H}px` });
    layer.appendChild(cv);
    const c = cv.getContext('2d');
    c.scale(ratio, ratio);
    // 沒有對象的動畫，只用來計時：delay 和 easing 交給瀏覽器算
    const rings = Array.from({ length: amount }, (_, i) => {
      const a = new Animation(new KeyframeEffect(null, null,
        { duration: 1100, delay: delay + i * 140, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'backwards' }));
      a.play();
      return { a, color: pal[i % 3] };
    });
    const draw = () => {
      c.clearRect(0, 0, W, H);
      let alive = false;
      rings.forEach(({ a, color }) => {
        const p = a.effect.getComputedTiming().progress;   // 播完是 null
        if (p === null) return;
        alive = true;
        const s = p < 0.6 ? 0.03 + 0.52 * p / 0.6 : 0.55 + 0.45 * (p - 0.6) / 0.4;   // 大小：.03 → .55 → 1
        const line = d * 0.018 * s;
        c.globalAlpha = p < 0.6 ? 1 : (1 - p) / 0.4;     // 後段淡出
        c.strokeStyle = color;
        c.lineWidth = line;
        c.beginPath();
        c.arc(x, y, (d * s - line) / 2, 0, 2 * Math.PI);
        c.stroke();
      });
      if (alive) requestAnimationFrame(draw); else cv.remove();
    };
    draw();
  };

  // 標誌一震：接住訊號
  const jolt = (delay, f = 1) => sig.animate([
    { transform: 'translate(0, 0) scale(1)' },
    { transform: `translate(${-4 * f}px, ${4 * f}px) scale(${1 + 0.04 * f})` },
    { transform: `translate(${3 * f}px, ${-3 * f}px)` },
    { transform: 'translate(0, 0) scale(1)' },
  ], { duration: 320, delay, easing: 'ease-out' });

  // 充能：天線頂端外的 4 道同心訊號弧（像收訊格）。第一次充能時 4 道空槽一起出現
  const slots = [];
  const arcPath = (r) => {
    const span = 32 * Math.PI / 180;
    const c = [TIP[0] + AXIS[0] * 6, TIP[1] + AXIS[1] * 6];
    const p = (a) => `${(c[0] + r * Math.cos(a)).toFixed(1)} ${(c[1] + r * Math.sin(a)).toFixed(1)}`;
    return `M${p(HEAD - span)}A${r} ${r} 0 0 1 ${p(HEAD + span)}`;
  };
  const charge = (level, delay = 0) => {
    if (!slots.length) {
      // 最外圈比天線頂端高 29 個單位，home.css 的 --u 和說明文字的下緣都替它留了位置
      [20, 32, 44, 56].forEach((r, i) => {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        Object.entries({ d: arcPath(r), class: 'bar', fill: 'none', 'stroke-width': 7 }).forEach(([key, v]) => s.setAttribute(key, v));
        sig.appendChild(s);
        slots.push(s);
        if (!calm.matches) s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: delay + i * 60, fill: 'backwards' });
      });
    }
    const s = slots[level - 1];
    s.classList.add('on');
    if (calm.matches) return;
    s.animate([
      { transform: 'scale(2.4)', opacity: 0, stroke: PINK },
      { transform: 'scale(.9)', opacity: 1, stroke: PINK, offset: 0.45 },
      { transform: 'scale(1)', opacity: 1, stroke: PINK, offset: 0.7 },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: 900, delay, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' });
  };

  // 宇宙的回答（第 500 次）：聯絡區由下往上換成深梅紫底，之後天線自己持續發送
  const finale = (delay) => {
    const flood = document.createElement('div');
    flood.className = 'contact-flood';
    flood.setAttribute('aria-hidden', 'true');
    box.prepend(flood);
    pal = [PINK, PAPER, INK];
    if (calm.matches) { box.classList.add('is-answered'); return; }
    flood.animate([{ clipPath: 'inset(100% 0 0)' }, { clipPath: 'inset(0)' }],
      { duration: 900, delay, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'backwards' });
    setTimeout(() => box.classList.add('is-answered'), delay + 700);   // 底色快蓋到上緣時，文字再轉白
    sig.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: 0.4 }, { transform: 'scale(1)' }],
      { duration: 700, delay: delay + 500, easing: 'cubic-bezier(.3,.7,.3,1)' });
    // 持續發送：畫面上看得到標誌時，每 2.4 秒自己射一段粉色圓弧
    setTimeout(() => setInterval(() => {
      const r = sig.getBoundingClientRect();
      if (document.hidden || r.bottom < 0 || r.top > innerHeight) return;
      emit(1, 320, 42);
    }, 2400), delay + 1600);
  };

  // 宇宙回應連載：到這些次數時，宇宙會回一句話。放不下一行時只從標點和 <wbr> 斷
  const REPLIES = {
    50: ['收到了。'],
    100: ['你還在？'],
    200: ['宇宙開始覺得<wbr>你有點可愛了。'],
    300: ['宇宙在想要怎麼<wbr>回應你的心意。'],
    400: ['宇宙似乎<wbr>準備好了。'],
    450: ['宇宙有點害羞，所以它決定<wbr>用唱的。'],
    500: ['這是<wbr>宇宙的回答。', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  };
  const answer = (at100, [zh, song]) => {
    reply.innerHTML = `${zh}<span>──宇宙</span>`
      + (song ? ` <a class="signal-song" href="${song}" target="_blank" rel="noopener">▶ 收聽</a>` : '');
    if (calm.matches) {
      if (at100) charge(at100);
      if (song) finale(0);
      return;
    }
    const arrive = receive(song ? 6 : 3);
    let text = arrive;
    if (at100) {                      // 充能：接住的瞬間衝擊波＋新的一道訊號弧
      jolt(arrive - 120, 2);
      shockwave(arrive - 60);
      charge(at100, arrive);
      text = arrive + 500;
    } else if (song) {                // 回答：4 道訊號弧依序閃，衝擊波，然後整塊換色
      jolt(arrive - 120, 3);
      slots.forEach((s, i) => s.animate([{ stroke: PINK }, { stroke: PINK, offset: 0.6 }, { stroke: 'currentColor' }],
        { duration: 500, delay: arrive + i * 90 }));
      shockwave(arrive + 300, 4);
      finale(arrive + 700);
      text = arrive + 1700;
    } else {
      jolt(arrive - 120);
    }
    reply.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      { duration: 500, delay: text, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'backwards' });
  };

  sigBtn.addEventListener('click', () => {
    presses += 1;
    const now = performance.now();
    combo = now - last < 450 ? Math.min(combo + 1, 10) : 0;
    last = now;
    const big = presses % 10 === 0;
    count.textContent = `×${presses}`;
    const line = REPLIES[presses];
    const at100 = presses % 100 === 0 && presses <= 400 ? presses / 100 : 0;
    if (line) setTimeout(() => answer(at100, line), 600);
    if (calm.matches) return;

    const tone = getComputedStyle(count).color;
    const huge = parseFloat(getComputedStyle(count).fontSize) > 50;   // 計數器本身已經很大時（寬螢幕），放大的幅度收小
    const [pop, tap] = huge ? [1.35, 1.12] : [1.6, 1.25];
    const popped = { transform: `scale(${pop})`, background: PINK, color: PAPER };
    count.animate(big
      ? [popped, { ...popped, offset: 0.3 }, { transform: 'scale(1)', background: 'transparent', color: tone }]
      : [{ transform: `scale(${tap})` }, { transform: 'scale(1)' }],
      { duration: big ? 600 : 320, easing: 'cubic-bezier(.2,.7,.2,1)' });

    const power = 1 + combo * 0.12 + (big ? 0.6 : 0);
    // 天線：壓進平台蓄力，再沿軸線彈出去（單位是 viewBox 座標）。每 10 次蓄得更深、更久
    const [ax, ay] = AXIS;
    const push = 10 * power, sink = big ? 14 : 6;
    wedge.animate([
      { transform: 'translate(0, 0) scale(1)' },
      { transform: `translate(${-ax * sink}px, ${-ay * sink}px) scale(${big ? 0.7 : 0.84})`, offset: big ? 0.4 : 0.25 },
      { transform: `translate(${ax * push}px, ${ay * push}px) scale(1.06)`, offset: big ? 0.55 : 0.5 },
      { transform: 'translate(0, 0) scale(1)' },
    ], { duration: big ? 640 : 420, easing: 'cubic-bezier(.3,.7,.3,1)' });

    if (!big) {                               // 天線彈起的那一刻射出。單按兩道，連按最多五道
      if (waves.length > 80) return;          // 連按太快時少畫幾道，畫面才不會卡。每 10 次的光束不能省
      emit(Math.min(2 + Math.floor(combo / 3), 5), 300 + combo * 45, 38 + combo * 1.6, 110);
      return;
    }
    // 每 10 次：收攏 → 光束和大波前射出畫面，C 轉一整圈
    const FIRE = 240;
    [0, 70].forEach((delay) => wave({ from: 170, to: 10, w: 8, half: 60, color: pal[0], delay, dur: 200 }));
    const core = box.classList.contains('is-answered') ? INK : PAPER;   // 光束中心條和文字的顏色相反，字壓在上面才讀得到
    wave({ beam: true, w: BEAM, color: pal[0], delay: FIRE, dur: 760 },
      { beam: true, w: 16, color: core, delay: FIRE + 60, dur: 620 });
    const diagonal = Math.hypot(innerWidth, innerHeight) / toViewport(TIP).k;   // 畫面的對角線，換成 viewBox 單位
    emit(4, Math.max(900, diagonal * 0.9), 58, FIRE, 34);
    // 圓環轉過文字時，文字後面墊一塊底色，把圓環挖開（和標誌本身的留白同一個做法）
    box.classList.add('is-spinning');
    const turn = ring.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-360deg)' }],
      { duration: 900, delay: FIRE, easing: 'cubic-bezier(.5,0,.2,1)' });
    turn.onfinish = () => { if (turn === spin) box.classList.remove('is-spinning'); };   // 還沒轉完又滿 10 次時，由後一圈收尾
    spin = turn;
  });
}
