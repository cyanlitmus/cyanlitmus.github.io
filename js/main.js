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

// ===== 小說：目錄切換（一次顯示一部，預設第一部） =====
document.querySelectorAll('[data-novels]').forEach((box) => {
  const tabs = [...box.querySelectorAll('.novel-tab')];
  const panels = tabs.map((t) => box.querySelector(t.getAttribute('href')));
  const nav = box.querySelector('.novel-index');

  nav.setAttribute('role', 'tablist');
  tabs.forEach((t, i) => {
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
  });

  // 封面預載：藏起來的分頁原本不會載入，第一次切換時圖還沒到，「破出」動畫會播在空白上。
  // 在頁面載入完、瀏覽器閒下來時才抓並先解碼，避免和捲動（例如用選單跳轉經過小說區）搶資源而卡頓。
  const covers = panels.map((p) => p.querySelector('.novel-cover img')).filter(Boolean);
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
    if (!instant) await ready(panels[i].querySelector('.novel-cover img'));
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
// 每按一次：信號圖形回彈、楔形往外推、放出粗圓環衝擊波和構成碎片。
// 連按（間隔 < 450ms）會累積連擊讓爆發變大；
// 每 10 次一次大爆發；50～450 宇宙會回話，每 100 次信號充能一圈；
// 第 500 次宇宙給出回答：一首歌（Never Gonna Give You Up，訪客自己點開，新分頁）。
const sigBtn = document.querySelector('.signal-btn');
if (sigBtn) {
  const box = sigBtn.closest('.contact');
  const sig = box.querySelector('.signal');
  const wedge = sig.querySelector('.wedge');
  const count = box.querySelector('.signal-count');
  const reply = box.querySelector('.signal-reply');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#d4517e', '#3d3249', '#000'];
  const rand = (a, b) => a + Math.random() * (b - a);
  let n = 0, combo = 0, last = 0;

  // 特效層：固定在視窗上、自己裁切。碎片飛出去不會撐大頁面——
  // 之前碎片放在聯絡區裡，飛到頁面底部以下會讓頁面變長又縮回，手機上整頁就跟著上下跳
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const spawn = (cls, x, y, w, h, css) => {
    const el = document.createElement('span');
    el.className = 'fx ' + cls;
    Object.assign(el.style, { left: `${x - w / 2}px`, top: `${y - h / 2}px`, width: `${w}px`, height: `${h}px` }, css);
    layer.appendChild(el);
    return el;
  };

  const origin = () => {   // 視窗座標
    const s = sig.getBoundingClientRect();
    return { x: s.left + s.width * 0.6, y: s.top + s.height * 0.4, w: s.width }; // 圓心：viewBox (240, 160)
  };

  // 宇宙回應連載：到這些次數時，宇宙會回一句話（圓環由外往內收回圓心，回覆由左掃開）
  const REPLIES = {
    50: ['收到了。', 'Received.'],
    100: ['你還在？', 'Still there?'],
    200: ['宇宙開始覺得你有點可愛了。', 'The universe is starting to find you kind of cute.'],
    300: ['宇宙在想要怎麼回應你的心意。', 'The universe is thinking about how to answer you.'],
    400: ['宇宙似乎準備好了。', 'The universe seems almost ready.'],
    450: ['宇宙有點害羞，所以它決定用唱的。', 'The universe is a little shy, so it decided to sing.'],
    500: ['這是宇宙的回答。', 'Here is the universe’s answer.', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  };
  const answer = ([zh, en, song]) => {
    reply.innerHTML = `${zh}──宇宙 <span lang="en">${en} — The Universe</span>`
      + (song ? ` <a class="signal-song" href="${song}" target="_blank" rel="noopener">▶ 收聽 <span lang="en">Listen</span></a>` : '');
    if (still.matches) return;
    const { x, y, w } = origin();
    for (let i = 0; i < 3; i += 1) {
      const r = spawn('fx-ring', x, y, w * 0.75, w * 0.75, { borderColor: colors[i], borderWidth: '10px' });
      r.animate([
        { transform: 'scale(2.6)', opacity: 0 },
        { transform: 'scale(1.2)', opacity: 1, offset: 0.6 },
        { transform: 'scale(.05)', opacity: 0 },
      ], { duration: 800, delay: i * 160, easing: 'cubic-bezier(.6,0,.8,.4)', fill: 'backwards' }).onfinish = () => r.remove();
    }
    sig.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
      { duration: 400, delay: 1100, easing: 'ease-out' });
    reply.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      { duration: 500, delay: 1150, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'backwards' });
  };

  // 充能：每 100 下，信號大圓裡多一圈同心圓
  const charge = (level) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    Object.entries({ cx: 240, cy: 160, r: 150 - level * 28, fill: 'none', stroke: 'currentColor', 'stroke-width': 3, class: 'charge' })
      .forEach(([k, v]) => c.setAttribute(k, v));
    sig.insertBefore(c, wedge);
    if (!still.matches) c.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'scale(1)' }],
      { duration: 600, delay: 900, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
  };

  sigBtn.addEventListener('click', () => {
    n += 1;
    const now = performance.now();
    combo = now - last < 450 ? Math.min(combo + 1, 10) : 0;
    last = now;
    const big = n % 10 === 0;
    count.textContent = `×${n}`;
    const line = REPLIES[n];
    if (line) setTimeout(() => answer(line), 600);
    if (n % 100 === 0 && n <= 400) charge(n / 100);
    if (still.matches) return;

    count.animate([{ transform: `scale(${big ? 2.2 : 1.5})` }, { transform: 'scale(1)' }],
      { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });

    const { x, y, w: sw } = origin();
    const power = 1 + combo * 0.12 + (big ? 0.8 : 0);

    sig.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(.9) rotate(-4deg)', offset: 0.25 },
      { transform: `scale(${1 + 0.05 * power})`, offset: 0.55 },
      { transform: 'scale(1)' },
    ], { duration: 450, easing: 'ease-out' });
    wedge.animate([
      { transform: 'translate(0, 0)' },
      { transform: `translate(${22 * power}px, ${-24 * power}px)`, offset: 0.3 },
      { transform: 'translate(0, 0)' },
    ], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });

    // 粗圓環衝擊波
    const size = sw * 0.75;
    for (let i = 0; i < (big ? 3 : 1); i += 1) {
      const r = spawn('fx-ring', x, y, size, size, { borderColor: colors[(n + i) % 3], borderWidth: `${big ? 14 : 8}px` });
      r.animate([
        { transform: 'scale(.15)', opacity: 1 },
        { transform: `scale(${1.6 * power})`, opacity: 0 },
      ], { duration: 900, delay: i * 130, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }).onfinish = () => r.remove();
    }

    // 構成碎片：方塊、長條、半圓
    if (layer.childElementCount > 240) return;
    const shards = Math.round((big ? 28 : 9) * Math.min(power, 2));
    for (let i = 0; i < shards; i += 1) {
      const kind = ['fx-sq', 'fx-bar', 'fx-half'][i % 3];
      const k = rand(10, 22);
      const w = kind === 'fx-bar' ? k * 2.6 : k;
      const h = kind === 'fx-half' ? k / 2 : k;
      const el = spawn(kind, x, y, w, h, { background: colors[Math.floor(rand(0, 3))] });
      const a = rand(0, Math.PI * 2);
      const d = rand(110, 230) * power;
      const rot = rand(-360, 360);
      const dx = Math.cos(a) * d;
      const dy = Math.sin(a) * d;
      el.animate([
        { transform: 'translate(0, 0) rotate(0) scale(.4)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(1)`, opacity: 1, offset: 0.7 },
        { transform: `translate(${dx * 1.08}px, ${dy * 1.08 + 30}px) rotate(${rot * 1.2}deg) scale(.9)`, opacity: 0 },
      ], { duration: rand(800, 1100), easing: 'cubic-bezier(.15,.8,.25,1)' }).onfinish = () => el.remove();
    }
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
      <polygon points="4,50 36,44 36,62" fill="#000"/>
      <g class="p-leg"><rect x="55" y="72" width="3" height="16" fill="#d4517e"/><rect x="51" y="86" width="10" height="3" fill="#d4517e"/></g>
      <g class="p-leg p-leg-b"><rect x="66" y="72" width="3" height="16" fill="#d4517e"/><rect x="62" y="86" width="10" height="3" fill="#d4517e"/></g>
      <g class="p-body">
        <ellipse cx="60" cy="58" rx="33" ry="19" fill="#9b98a6"/>
        <g class="p-wing">
          <polygon points="34,50 78,44 58,68" fill="#3d3249"/>
          <rect x="44" y="51" width="22" height="4" fill="#000" transform="rotate(-8 55 53)"/>
          <rect x="46" y="58" width="16" height="4" fill="#000" transform="rotate(-8 54 60)"/>
        </g>
        <rect x="77" y="35" width="14" height="22" fill="#d4517e"/>
        <g class="p-head">
          <circle cx="92" cy="30" r="11" fill="#66646f"/>
          <circle cx="95" cy="27" r="3" fill="#d4517e"/><circle cx="95.5" cy="27" r="1.3" fill="#000"/>
          <polygon points="102,28 113,32 102,35" fill="#000"/>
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
