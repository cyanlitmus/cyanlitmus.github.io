// ===== Mobile nav toggle =====
const toggle = document.querySelector('.nav-toggle');
const menu = document.getElementById('nav-menu');

toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') === 'true';
  toggle.setAttribute('aria-expanded', String(!open));
  menu.classList.toggle('open', !open);
});

menu.addEventListener('click', (e) => {
  if (e.target.closest('a')) {
    toggle.setAttribute('aria-expanded', 'false');
    menu.classList.remove('open');
  }
});

// ===== Highlight current section in nav =====
const links = [...menu.querySelectorAll('a[href^="#"]')];
const sections = links
  .map((a) => document.querySelector(a.getAttribute('href')))
  .filter(Boolean);

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) =>
        a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id)
      );
    });
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
sections.forEach((s) => observer.observe(s));

// ===== 乾淨網址 =====
// 頁內 # 連結：攔下點擊，平滑捲動到目標，網址不加 #xxx。
// 從別頁帶 # 進來（例如開發技能頁的「小說」），或網址是 /index.html 時，載入後把網址整理成乾淨的樣子。
// 直接貼上 …/#novels 依然有效：瀏覽器會先跳到該段，之後才清掉網址。
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const id = a.getAttribute('href').slice(1);
  const target = id && document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  if (id === 'top') window.scrollTo({ top: 0, behavior });
  else target.scrollIntoView({ behavior, block: 'start' });
  // 焦點跟著移過去，鍵盤與螢幕閱讀器使用者才不會留在原地
  if (!target.matches('a, button, input, textarea, select, [tabindex]')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});

window.addEventListener('load', () => {
  if (location.protocol === 'file:') return;   // 本機預覽不處理（資料夾路徑無法直接開）
  const path = location.pathname.replace(/index\.html$/, '');
  if (path !== location.pathname || location.hash) {
    setTimeout(() => history.replaceState(null, '', path + location.search), 0);
  }
});

// ===== Back to top：捲過第一屏後出現 =====
const toTop = document.querySelector('.to-top');
const foot = document.querySelector('.foot');
if (toTop) {
  const update = () => {
    toTop.classList.toggle('show', window.scrollY > window.innerHeight * 0.6);
    // 頁尾進入畫面時，按鈕往上推，停在頁尾上方，不蓋住頁尾連結
    const overlap = foot ? Math.max(0, window.innerHeight - foot.getBoundingClientRect().top) : 0;
    toTop.style.transform = overlap ? `translateY(${-overlap}px)` : '';
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

// ===== 作品目錄切換（小說、遊戲共用；一次顯示一部，預設第一部） =====
document.querySelectorAll('[data-tabs]').forEach((box) => {
  // 目錄連結的 href 要對得上面板 id。對不上的那顆略過（主控台提示），
  // 不讓單一錯字丟出錯誤、連帶讓整支 main.js 停擺（稱號說明、彩蛋都會失效）。
  const tabs = [...box.querySelectorAll('.tab')].filter((t) => {
    const ok = !!box.querySelector(t.getAttribute('href'));
    if (!ok) console.warn('作品目錄：找不到面板', t.getAttribute('href'));
    return ok;
  });
  const nav = box.querySelector('.tab-index');
  if (!tabs.length || !nav) return;
  const panels = tabs.map((t) => box.querySelector(t.getAttribute('href')));

  nav.setAttribute('role', 'tablist');
  tabs.forEach((t, i) => {
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
  });

  // 封面預載：藏起來的分頁原本不會載入，第一次切換時圖還沒到，「破出」動畫會播在空白上。
  // 在頁面載入完、瀏覽器閒下來時才抓並先解碼，避免和捲動（例如用選單跳轉經過小說區）搶資源而卡頓。
  const covers = panels.map((p) => p.querySelector('.entry-cover img')).filter(Boolean);
  let warmed = false;
  const warm = () => {
    if (warmed) return;
    warmed = true;
    covers.forEach((img) => {
      img.loading = 'eager';
      const pre = new Image();            // 用一張看不見的複本先在背景解碼
      pre.decoding = 'async';
      pre.sizes = img.sizes;
      pre.srcset = img.srcset;
      pre.src = img.src;
      pre.decode().catch(() => {});
    });
  };
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
  // 訪客開了「省數據」模式就不預載，改回切換時才下載（ready() 會處理）
  const saveData = navigator.connection && navigator.connection.saveData;
  if (!saveData) window.addEventListener('load', () => idle(warm, { timeout: 4000 }));

  // 切換時若封面還沒解碼完，先等它（最多 700ms），動畫才會從有圖的狀態開始
  const ready = (img) => {
    if (!img || (img.complete && img.naturalWidth)) return Promise.resolve();
    img.loading = 'eager';
    return Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))]);
  };

  let ticket = 0;
  const select = async (i, focus, instant) => {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (focus) tabs[i].focus();
    const mine = ++ticket;
    if (!instant) await ready(panels[i].querySelector('.entry-cover img'));
    if (mine !== ticket) return;   // 等待中又切到別本：以最後一次為準
    panels.forEach((p, k) => { p.hidden = k !== i; });
  };

  tabs.forEach((t, i) => t.addEventListener('click', (e) => { e.preventDefault(); select(i); }));
  nav.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowRight') select((i + 1) % tabs.length, true);
    else if (e.key === 'ArrowLeft') select((i - 1 + tabs.length) % tabs.length, true);
    else return;
    e.preventDefault();
  });

  box.classList.add('is-live');
  select(0, false, true);   // 初始：立刻只留第一本，不等圖
});

// ===== 關於：稱號標籤，點一下展開說明（一次一個；沒有 JS 時說明全部顯示） =====
const chips = [...document.querySelectorAll('.chip')];
chips.forEach((chip) => {
  document.getElementById(chip.getAttribute('aria-controls')).hidden = true;
  chip.addEventListener('click', () => {
    const open = chip.getAttribute('aria-expanded') !== 'true';
    chips.forEach((c) => {
      const on = open && c === chip;
      c.setAttribute('aria-expanded', String(on));
      document.getElementById(c.getAttribute('aria-controls')).hidden = !on;
    });
  });
});

// ===== Contact: send a signal =====
// 「平台上的天線」：圖形是 CL 標誌（座標規則見 /logo/），viewBox 3.3 -49.2 408.9 408.9。
// 每按一次：粉色天線壓進平台蓄力再彈起，粗圓弧沿 5:2 軸線從 C 的開口射出去；連按圓弧越多、射得越遠。
// 每 10 次：一道粗光束沿軸線貫穿畫面、C 轉一整圈、計數器反白。
// 50～450 宇宙回話：圓弧反方向飛回來被 C 接住，標誌一震，台詞才出現。
// 每 100 次（充能）：接住訊號的瞬間，衝擊波從 C 掃過整個畫面，天線頂端多亮一道訊號弧（4 道滿格）。
// 第 500 次宇宙給出回答：一首歌（Never Gonna Give You Up，訪客自己點開，新分頁）；
//   同時聯絡區整塊由下往上換成深梅紫底、標誌反白，之後天線自己持續發送訊號——不會再變回去。
const sigBtn = document.querySelector('.signal-btn');
if (sigBtn) {
  const section = sigBtn.closest('.sec');
  const box = sigBtn.closest('.contact');
  const sig = box.querySelector('.signal');
  const ring = sig.querySelector('.ring');
  const wedge = sig.querySelector('.wedge');
  const count = box.querySelector('.signal-count');
  const reply = box.querySelector('.signal-reply');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const css = getComputedStyle(document.documentElement), tok = (n) => css.getPropertyValue(n).trim();   // 顏色讀 CSS 色票，不寫死
  const PINK = tok('--marker'), PLUM = tok('--signal'), INK = tok('--ink'), PAPER = tok('--paper');
  let pal = [PINK, PLUM, INK];          // 回答之後換成 [PINK, PAPER, INK]（深梅紫底上看得見）
  let n = 0, combo = 0, last = 0;

  // 標誌幾何（viewBox 座標）
  const VB = { x: 3.3, y: -49.2, w: 408.9 };
  const O = [200, 190];                       // C 的圓心
  const TIP = [297.9, -12.9];                 // 楔形上端面的中點：電波從這裡出發
  const AXIS = [2 / Math.sqrt(29), -5 / Math.sqrt(29)];   // 軸線 5:2，往右上
  const TILT = 21.8;                          // 軸線和正上方的夾角（度）

  // 特效層：固定在視窗上、自己裁切。圓弧飛出去不會撐大頁面——
  // 之前碎片放在聯絡區裡，飛到頁面底部以下會讓頁面變長又縮回，手機上整頁就跟著上下跳
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  // viewBox 座標 → 視窗座標；k：1 個 viewBox 單位等於幾 px
  const screen = ([ux, uy]) => {
    const r = sig.getBoundingClientRect();
    const k = r.width / VB.w;
    return { x: r.left + (ux - VB.x) * k, y: r.top + (uy - VB.y) * k, k };
  };
  const fx = (cls, x, y, w, h, html = '') => {
    const el = document.createElement('span');
    el.className = 'fx ' + cls;
    Object.assign(el.style, { left: `${x - w / 2}px`, top: `${y - h / 2}px`, width: `${w}px`, height: `${h}px` });
    el.innerHTML = html;
    layer.appendChild(el);
    return el;
  };
  const gone = (anim, el) => { anim.onfinish = () => el.remove(); };

  // 一段平頭粗圓弧（±35°），圓心在元素中心、開口朝上；再轉 TILT 度對準軸線
  const arc = (size, color) => {
    const { x, y } = screen(TIP);
    return fx('fx-arc', x, y, size, size,
      `<svg viewBox="-50 -50 100 100"><path d="M-22.94 -32.77A40 40 0 0 1 22.94 -32.77" fill="none" stroke="${color}" stroke-width="16"/></svg>`);
  };
  const at = (d, s) => `rotate(${TILT}deg) translateY(${-d}px) scale(${s})`;

  // 發射：count 段圓弧依序射出，dist 是飛行距離（px）
  const emit = (count, dist, size, delay = 0, offset = 0, colors = pal) => {
    for (let i = 0; i < count; i += 1) {
      const el = arc(size, colors[(offset + i) % colors.length]);
      gone(el.animate([
        { transform: at(0, 0.3), opacity: 1 },
        { transform: at(dist * 0.5, 0.7), opacity: 1, offset: 0.55 },
        { transform: at(dist, 1), opacity: 0 },
      ], { duration: 800, delay: delay + i * 100, easing: 'cubic-bezier(.3,.5,.4,1)', fill: 'backwards' }), el);
    }
  };

  // 接收：圓弧從遠處沿軸線飛回 C 的開口，回傳最後一段到達的時間（ms）
  const receive = (count, dist, size) => {
    for (let i = 0; i < count; i += 1) {
      const el = arc(size, pal[i % 3]);
      gone(el.animate([
        { transform: at(dist, 1.1), opacity: 0 },
        { transform: at(dist * 0.4, 0.6), opacity: 1, offset: 0.5 },
        { transform: at(-dist * 0.08, 0.3), opacity: 0 },
      ], { duration: 700, delay: i * 120, easing: 'cubic-bezier(.6,0,.8,.5)', fill: 'backwards' }), el);
    }
    return 700 + (count - 1) * 120;
  };

  // 光束（每 10 次）：楔形上端那麼寬的粗條，沿軸線一路射出畫面，再收細消失
  const beam = () => {
    const { x, y, k } = screen(TIP);
    const len = Math.hypot(innerWidth, innerHeight);
    [[PINK, 70, 0], [pal[2], 26, 70]].forEach(([color, w, delay]) => {
      const el = fx('fx-beam', x, y - len / 2, w * k, len);
      el.style.background = color;
      gone(el.animate([
        { transform: `rotate(${TILT}deg) scale(1, 0)` },
        { transform: `rotate(${TILT}deg) scale(1, 1)`, offset: 0.35 },
        { transform: `rotate(${TILT}deg) scale(0, 1)` },
      ], { duration: 650, delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }), el);
    });
  };

  // 衝擊波（每 100 次）：三道粗圓環從 C 的圓心掃過整個畫面
  // 畫在一張和視窗一樣大的 canvas 上。圓環直徑是螢幕對角線的兩倍，若做成元素再縮放，
  // 手機（3 倍螢幕）每道要配置約 100 MB 的貼圖，三道同時出現就會卡住
  const shockwave = (delay, rings = 3) => {
    const { x, y } = screen(O);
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
    const waves = Array.from({ length: rings }, (_, i) => {
      const a = new Animation(new KeyframeEffect(null, null,
        { duration: 1100, delay: delay + i * 140, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'backwards' }));
      a.play();
      return { a, color: pal[i % 3] };
    });
    const draw = () => {
      c.clearRect(0, 0, W, H);
      let alive = false;
      waves.forEach(({ a, color }) => {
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
    { transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${-4 * f}px, ${4 * f}px) scale(${1 + 0.04 * f})` },
    { transform: `translate(${3 * f}px, ${-3 * f}px)` }, { transform: 'translate(0, 0) scale(1)' },
  ], { duration: 320, delay, easing: 'ease-out' });

  // 充能：天線頂端外的 4 道同心訊號弧（像收訊格）。第一次充能時 4 道空槽一起出現
  const slots = [];
  const arcPath = (r) => {
    const a0 = Math.atan2(AXIS[1], AXIS[0]), span = 32 * Math.PI / 180;
    const c = [TIP[0] + AXIS[0] * 6, TIP[1] + AXIS[1] * 6];
    const p = (a) => `${(c[0] + r * Math.cos(a)).toFixed(1)} ${(c[1] + r * Math.sin(a)).toFixed(1)}`;
    return `M${p(a0 - span)}A${r} ${r} 0 0 1 ${p(a0 + span)}`;
  };
  const charge = (level, delay = 0) => {
    if (!slots.length) {
      [28, 46, 64, 82].forEach((r, i) => {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        Object.entries({ d: arcPath(r), class: 'bar', fill: 'none', 'stroke-width': 11 }).forEach(([key, v]) => s.setAttribute(key, v));
        sig.appendChild(s);
        slots.push(s);
        if (!still.matches) s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: delay + i * 60, fill: 'backwards' });
      });
    }
    const s = slots[level - 1];
    s.classList.add('on');
    if (still.matches) return;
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
    section.prepend(flood);
    pal = [PINK, PAPER, INK];
    if (still.matches) { section.classList.add('is-answered'); return; }
    flood.animate([{ clipPath: 'inset(100% -100vmax 0)' }, { clipPath: 'inset(0 -100vmax 0)' }],
      { duration: 900, delay, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'backwards' });
    setTimeout(() => section.classList.add('is-answered'), delay + 700);   // 底色快蓋到上緣時，文字再轉白
    sig.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: 0.4 }, { transform: 'scale(1)' }],
      { duration: 700, delay: delay + 500, easing: 'cubic-bezier(.3,.7,.3,1)' });
    // 持續發送：畫面上看得到標誌時，每 2.4 秒自己射一段粉色圓弧
    setTimeout(() => setInterval(() => {
      const r = sig.getBoundingClientRect();
      if (document.hidden || r.bottom < 0 || r.top > innerHeight) return;
      emit(1, 140 * (r.width / VB.w), 210 * (r.width / VB.w), 0, 0, [PINK]);
    }, 2400), delay + 1600);
  };

  // 宇宙回應連載：到這些次數時，宇宙會回一句話
  const REPLIES = {
    50: ['收到了。'],
    100: ['你還在？'],
    200: ['宇宙開始覺得你有點可愛了。'],
    300: ['宇宙在想要怎麼回應你的心意。'],
    400: ['宇宙似乎準備好了。'],
    450: ['宇宙有點害羞，所以它決定用唱的。'],
    500: ['這是宇宙的回答。', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  };
  const answer = (at100, [zh, song]) => {
    reply.innerHTML = `${zh}──宇宙`
      + (song ? ` <a class="signal-song" href="${song}" target="_blank" rel="noopener">▶ 收聽</a>` : '');
    if (still.matches) {
      if (at100) charge(at100);
      if (song) finale(0);
      return;
    }
    const { k } = screen(TIP);
    const arrive = receive(song ? 6 : 3, 200 * k, 230 * k);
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
    n += 1;
    const now = performance.now();
    combo = now - last < 450 ? Math.min(combo + 1, 10) : 0;
    last = now;
    const big = n % 10 === 0;
    count.textContent = `×${n}`;
    const line = REPLIES[n];
    const at100 = n % 100 === 0 && n <= 400 ? n / 100 : 0;
    if (line) setTimeout(() => answer(at100, line), 600);
    if (still.matches) return;

    const tone = getComputedStyle(count).color;
    count.animate(big
      ? [{ transform: 'scale(2.6)', background: PINK, color: PAPER }, { transform: 'scale(2.6)', background: PINK, color: PAPER, offset: 0.3 }, { transform: 'scale(1)', background: 'transparent', color: tone }]
      : [{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }],
      { duration: big ? 600 : 320, easing: 'cubic-bezier(.2,.7,.2,1)' });

    const power = 1 + combo * 0.12 + (big ? 0.6 : 0);
    // 天線：壓進平台蓄力，再沿軸線彈出去（單位是 viewBox 座標）
    const [ax, ay] = AXIS;
    const push = 10 * power;
    wedge.animate([
      { transform: 'translate(0, 0) scale(1)' },
      { transform: `translate(${-ax * 6}px, ${-ay * 6}px) scale(.84)`, offset: 0.25 },
      { transform: `translate(${ax * push}px, ${ay * push}px) scale(1.06)`, offset: 0.5 },
      { transform: 'translate(0, 0) scale(1)' },
    ], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' });

    // 每 10 次：光束貫穿畫面、C 轉一整圈
    if (big) {
      beam();
      ring.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-360deg)' }],
        { duration: 800, easing: 'cubic-bezier(.5,0,.2,1)' });
    }

    // 電波：在天線彈起的那一刻射出
    if (layer.childElementCount > 120) return;
    const { k } = screen(TIP);
    const arcs = Math.min(2 + Math.floor(combo / 3), 5);   // 單按兩段，連按越疊越多
    emit(arcs, 120 * k * power, 210 * k, 110, n);
    if (big) [1, 2].forEach((w) => emit(3, 160 * k * power, (210 + w * 40) * k, 110 + w * 220, n + w));
  });
}

// ===== 彩蛋：鴿子 =====
// 連點頭像 3 次，一隻幾何鴿子從畫面底部點著頭走過去，中途停下來啄兩下。
// 點牠會「咕咕！」一聲飛走。（自介：和小動物相處良好，尤其是鴿子）
const avatar = document.querySelector('.about-card .avatar');
if (avatar) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const PIGEON = `
    <svg viewBox="0 0 120 96" aria-hidden="true">
      <polygon points="4,50 36,44 36,62" style="fill:var(--ink)"/>
      <g class="p-leg"><rect x="55" y="72" width="3" height="16" style="fill:var(--marker)"/><rect x="51" y="86" width="10" height="3" style="fill:var(--marker)"/></g>
      <g class="p-leg p-leg-b"><rect x="66" y="72" width="3" height="16" style="fill:var(--marker)"/><rect x="62" y="86" width="10" height="3" style="fill:var(--marker)"/></g>
      <g class="p-body">
        <ellipse cx="60" cy="58" rx="33" ry="19" style="fill:var(--pigeon)"/>
        <g class="p-wing">
          <polygon points="34,50 78,44 58,68" style="fill:var(--signal)"/>
          <rect x="44" y="51" width="22" height="4" style="fill:var(--ink)" transform="rotate(-8 55 53)"/>
          <rect x="46" y="58" width="16" height="4" style="fill:var(--ink)" transform="rotate(-8 54 60)"/>
        </g>
        <rect x="77" y="35" width="14" height="22" style="fill:var(--marker)"/>
        <g class="p-head">
          <circle cx="92" cy="30" r="11" style="fill:var(--steel)"/>
          <circle cx="95" cy="27" r="3" style="fill:var(--marker)"/><circle cx="95.5" cy="27" r="1.3" style="fill:var(--ink)"/>
          <polygon points="102,28 113,32 102,35" style="fill:var(--ink)"/>
        </g>
      </g>
    </svg>`;
  let taps = 0, tapTimer = 0, pigeon = null;

  const coo = (el) => {
    const r = el.getBoundingClientRect();
    const t = document.createElement('span');
    t.className = 'pigeon-coo';
    t.textContent = '咕咕！';
    Object.assign(t.style, { left: `${r.left + r.width * 0.6}px`, top: `${r.top - 18}px` });
    document.body.appendChild(t);
    t.animate([{ transform: 'translateY(6px) scale(.6)', opacity: 0 }, { transform: 'translateY(-4px) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'translateY(-18px)', opacity: 0 }],
      { duration: 900, easing: 'ease-out' }).onfinish = () => t.remove();
  };

  const release = async () => {
    const p = document.createElement('button');
    p.type = 'button';
    p.className = 'pigeon';
    p.setAttribute('aria-label', '鴿子（點牠會飛走） Pigeon');
    p.innerHTML = PIGEON;
    document.body.appendChild(p);
    pigeon = p;
    const W = innerWidth;
    let flying = false;
    const anims = [];

    p.addEventListener('click', () => {
      if (flying) return;
      flying = true;
      coo(p);
      const x = p.getBoundingClientRect().left;
      anims.forEach((a) => a.cancel());
      p.querySelector('.p-wing').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(-1.3)' }, { transform: 'scaleY(1)' }],
        { duration: 160, iterations: Infinity });
      p.animate([{ transform: `translateX(${x}px)` }, { transform: `translate(${x + 260}px, -${innerHeight}px) rotate(-12deg)` }],
        { duration: 1100, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }).onfinish = () => { p.remove(); pigeon = null; };
    });

    if (still.matches) {   // 減少動態：只是出現在角落，過一會兒離開
      p.style.transform = 'translateX(16px)';
      setTimeout(() => { if (!flying) { p.remove(); pigeon = null; } }, 5000);
      return;
    }

    const bob = (sel, frames, d) => anims.push(p.querySelector(sel).animate(frames, { duration: d, iterations: Infinity }));
    bob('.p-head', [{ transform: 'translateX(-3px)' }, { transform: 'translateX(5px)', offset: 0.35 }, { transform: 'translateX(5px)', offset: 0.7 }, { transform: 'translateX(-3px)' }], 520);
    bob('.p-leg', [{ transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-14deg)' }], 520);
    bob('.p-leg-b', [{ transform: 'rotate(14deg)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }], 520);
    bob('.p-body', [{ transform: 'translateY(0)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }], 260);

    const walk = (from, to) => {
      const a = p.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: Math.abs(to - from) / 0.09, fill: 'forwards' });   // 約 90px/s
      anims.push(a);
      return a.finished;
    };
    const mid = Math.round(W * (0.35 + Math.random() * 0.3));
    try {
      await walk(-130, mid);
      anims.slice(0, 4).forEach((a) => a.pause());          // 停下來啄地
      const peck = p.querySelector('.p-head').animate(
        [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(4px,16px) rotate(40deg)', offset: 0.4 }, { transform: 'translate(0,0) rotate(0)' }],
        { duration: 450, iterations: 2, delay: 250 });
      anims.push(peck);
      await peck.finished;
      anims.slice(0, 4).forEach((a) => a.play());
      await walk(mid, W + 20);
      p.remove();
      pigeon = null;
    } catch (e) { /* 被點了飛走：動畫取消 */ }
  };

  avatar.addEventListener('click', () => {
    taps += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { taps = 0; }, 900);
    if (taps >= 3 && !pigeon) { taps = 0; release(); }
  });
}

// ===== Footer year =====
document.getElementById('year').textContent = new Date().getFullYear();
