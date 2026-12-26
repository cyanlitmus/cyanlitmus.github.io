// 首頁：作品名冊、稱號、複製信箱、電波、鴿子

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

// ===== 開場動畫 =====
// 捲動不會打斷。封面離開畫面（或一載入就在頁面下方）時先暫停，捲回來再接著播。
// 點按或按 Tab 代表訪客要開始操作，直接完成
{
  const root = document.documentElement;
  const cover = document.querySelector('.first');
  const seen = new IntersectionObserver(([e]) => root.classList.toggle('is-held', e.intersectionRatio < 0.25), { threshold: 0.25 });
  seen.observe(cover);
  const enter = (e) => {
    if (e.type === 'keydown' && e.key !== 'Tab') return;
    root.classList.add('is-in');
    root.classList.remove('is-held');
    seen.disconnect();
    ['click', 'keydown'].forEach((t) => removeEventListener(t, enter));
  };
  ['click', 'keydown'].forEach((t) => addEventListener(t, enter));
}

// ===== 隱藏開關 =====
// 人物連點五下，再連點「柯青」五下：打開（或收起）標誌和設計規範的入口。停三秒或點到別處就重來。
// 人物和名字上面可能疊著其他圖層，所以用點擊的座標找
{
  const keys = document.querySelector('.keys');
  let art = 0, name = 0, last = 0;
  document.addEventListener('click', (e) => {
    const hit = !e.target.closest('a, button') && document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.matches('.hero-art img, .slim-art img, .hero-name .zh, .slim-zh'));
    if (!hit || e.timeStamp - last > 3000) art = name = 0;
    last = e.timeStamp;
    if (!hit) return;
    if (hit.matches('img')) { art += 1; name = 0; return; }
    if (art < 5) { art = 0; return; }
    name += 1;
    if (name < 5) return;
    art = name = 0;
    keys.hidden = !keys.hidden;
    if (!keys.hidden) keys.scrollIntoView({ block: 'nearest' });
  });
}

// ===== 作品名冊（遊戲、小說共用；舞台一次放一部，預設第一部） =====
// 沒有 JS 時，名冊是跳到各作品的目錄，作品依序列出
document.querySelectorAll('[data-roster]').forEach((box) => {
  box.classList.add('is-live');
  const list = box.querySelector('.roster');
  if (!list) { box.querySelector('.work').classList.add('is-on'); return; }   // 只有一部

  // 目錄連結的 href 要對得上作品 id。對不上的那格略過（主控台提示），不讓單一錯字連帶讓整支程式停擺
  const cells = [...list.querySelectorAll('.cell')].filter((c) => {
    const ok = !!box.querySelector(c.getAttribute('href'));
    if (!ok) console.warn('作品名冊：找不到作品', c.getAttribute('href'));
    return ok;
  });
  const works = cells.map((c) => box.querySelector(c.getAttribute('href')));
  list.setAttribute('role', 'tablist');
  cells.forEach((c, i) => {
    c.setAttribute('role', 'tab');
    c.setAttribute('aria-controls', works[i].id);
    works[i].setAttribute('role', 'tabpanel');
    works[i].setAttribute('aria-label', cells[i].getAttribute('aria-label'));
  });

  // 封面預載：沒顯示的作品原本不會載入，第一次切換時圖還沒到，動畫會播在空白上。
  // 在頁面載入完、瀏覽器閒下來時才抓並先解碼，避免和捲動搶資源。訪客開了「省數據」就不預載
  const covers = works.map((w) => w.querySelector('.cover img'));
  const load = (img) => { img.loading = 'eager'; return img.decode().catch(() => {}); };
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
  if (!(navigator.connection && navigator.connection.saveData)) {
    addEventListener('load', () => idle(() => covers.forEach(load), { timeout: 4000 }));
  }

  let ticket = 0;
  const select = async (i, { focus, instant } = {}) => {
    cells.forEach((c, k) => {
      c.setAttribute('aria-selected', String(k === i));
      c.tabIndex = k === i ? 0 : -1;
    });
    if (focus) cells[i].focus();
    const mine = ++ticket;
    if (!instant) await Promise.race([load(covers[i]), new Promise((r) => setTimeout(r, 700))]);   // 圖最多等 0.7 秒
    if (mine !== ticket) return;   // 等待中又切到別部：以最後一次為準
    works.forEach((w, k) => { w.classList.toggle('is-on', k === i); });
    if (!instant) { box.classList.remove('is-entering', 'is-waiting'); replay(box, 'is-swapping'); }
  };
  cells.forEach((c, i) => c.addEventListener('click', (e) => { e.preventDefault(); select(i); }));
  list.addEventListener('keydown', (e) => {
    const i = cells.indexOf(document.activeElement), n = cells.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    select(to, { focus: true });
  });
  select(0, { instant: true });
});

// ===== 遊戲名稱：預設字級剛好讓 eraTCL 撐滿欄寬，其他名稱依實際長度縮放；中文太長時排成兩行 =====
const gameTitles = [...document.querySelectorAll('.games h3')];
const fitTitles = () => gameTitles.forEach((h) => {
  if (!h.offsetParent) return;
  h.style.removeProperty('--max');
  h.classList.remove('is-two');
  const range = document.createRange();
  range.selectNodeContents(h);
  const fit = h.clientWidth / range.getBoundingClientRect().width;
  if (fit > 0.995) return;
  const size = parseFloat(getComputedStyle(h).fontSize) * fit;   // 一行剛好放得下的字級
  const two = h.lang !== 'en' && fit < 0.5;
  h.classList.toggle('is-two', two);
  h.style.setProperty('--max', `${(two ? size * 1.8 : size).toFixed(1)}px`);
});
document.fonts.ready.then(fitTitles);
addEventListener('resize', fitTitles);
document.querySelector('.games .roster')?.addEventListener('click', () => setTimeout(fitTitles, 20));

// ===== 遊戲、小說、關於的進場：第一次捲到畫面中間才播，離開就暫停，捲回來接著播 =====
// 樣式由這裡加上，程式沒有執行時內容照常顯示。訪客在這一段點按或把焦點移進來，立刻完成
// 點頁內連結時，等捲到定位才開演：路過的段落不會先播掉，抵達的段落從頭播
let jumping = false;
const updates = [];
document.addEventListener('click', (e) => {
  if (!e.target.closest('a[href^="#"]')) return;
  jumping = true;
  let timer = 0;
  const y0 = scrollY;
  const land = () => { clearTimeout(timer); removeEventListener('scrollend', land); jumping = false; updates.forEach((f) => f()); };
  addEventListener('scrollend', land);
  timer = setTimeout(() => (scrollY === y0 ? land() : timer = setTimeout(land, 900)), 300);   // 沒有移動，或瀏覽器不支援 scrollend
});
if (!calm.matches) document.querySelectorAll('.games, .novels, .about').forEach((box) => {
  const img = box.querySelector('.is-on .cover img');
  box.classList.add('is-entering', 'is-waiting');
  let ready = false, inView = false, watching = false;
  // 關於：等級從 1 數到 23。寬度先固定，旁邊的字才不會跟著動
  const level = box.querySelector('.level b');
  const full = level && level.textContent;
  const countUp = () => new Promise((finish) => {   // 慢、快、慢：開頭和最後幾級看得清楚，中間連跳
    const max = parseInt(full.replace(/\D/g, ''), 10), span = 1700;
    let spent = -300, last = performance.now();
    level.style.minWidth = `${level.getBoundingClientRect().width}px`;
    const step = (now) => {
      if (!watching || !box.classList.contains('is-entering')) return;
      if (!box.classList.contains('is-waiting')) spent += now - last;
      last = now;
      const p = Math.max(0, Math.min(spent / span, 1));   // 字先長出來，再開始數
      const e = p < 0.5 ? 4 * p ** 3 : 1 - 4 * (1 - p) ** 3;
      level.textContent = full.replace(/\d+/, Math.floor(1 + (max - 1) * e));   // 捨去小數：p 到 1 才升到最後一級
      if (p < 1) requestAnimationFrame(step);
      else finish();
    };
    requestAnimationFrame(step);
  });
  const update = () => {
    box.classList.toggle('is-waiting', !(ready && inView && !jumping));
    if (!ready || !inView || jumping || watching) return;
    watching = true;
    Promise.all([level && countUp(), ...box.getAnimations({ subtree: true }).map((a) => a.finished)]).then(() => done(), () => {});
  };
  const middle = new IntersectionObserver(([e]) => { inView = e.isIntersecting; update(); }, { rootMargin: '-25% 0px' });
  // 封面是延遲載入，而且一開始被裁切藏住，瀏覽器可能不會去抓。快捲到時主動載入，載好（或等滿 0.8 秒）才開演
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    if (img) img.loading = 'eager';
    Promise.race([img ? img.decode().catch(() => {}) : 0, new Promise((r) => setTimeout(r, 800))]).then(() => { ready = true; update(); });
  }, { rootMargin: '100% 0px' });
  const done = (e) => {
    if (e && e.target === box) return;   // 點頁內連結時，焦點會移到段落本身，不算訪客在操作
    if (level) { level.textContent = full; level.style.minWidth = ''; }
    box.classList.remove('is-entering', 'is-waiting');
    middle.disconnect();
    near.disconnect();
    ['click', 'focusin'].forEach((t) => box.removeEventListener(t, done));
    ready = false;
  };
  updates.push(() => { if (box.classList.contains('is-entering')) update(); });
  middle.observe(box);
  near.observe(box);
  ['click', 'focusin'].forEach((t) => box.addEventListener(t, done));
});

// ===== 關於：稱號，選一個看說明 =====
const chips = [...document.querySelectorAll('.chip')];
chips.forEach((chip) => chip.addEventListener('click', () => chips.forEach((c) => {
  c.setAttribute('aria-pressed', String(c === chip));
  document.getElementById(c.getAttribute('aria-controls')).classList.toggle('is-on', c === chip);
})));

// ===== 聯絡區的高度：和開發技能色帶、頁尾合起來是一屏 =====
const contact = document.querySelector('.contact');
const tail = () => contact.style.setProperty('--tail',
  `${document.querySelector('.dev-band').offsetHeight + document.querySelector('.foot').offsetHeight}px`);
tail();
addEventListener('resize', tail);

// ===== 複製信箱：瀏覽器不允許寫入剪貼簿時，改成選取信箱讓訪客自己複製 =====
const copy = document.querySelector('.copy');
copy.addEventListener('click', async () => {
  const mail = document.querySelector('.mail');
  let done = true;
  try { await navigator.clipboard.writeText(mail.textContent); } catch (e) {
    getSelection().selectAllChildren(mail);
    done = false;
  }
  copy.textContent = done ? '已複製' : '已選取信箱';
  copy.classList.add('is-done');
  clearTimeout(copy.timer);
  copy.timer = setTimeout(() => { copy.textContent = '複製信箱'; copy.classList.remove('is-done'); }, 2000);
});

// ===== Contact: send a signal =====
// 「平台上的天線」：圖形是 CL 標誌（座標規則見 /logo/），viewBox 3.3 -49.2 408.9 408.9。
// 每按一次：粉色天線壓進平台蓄力再彈起，波前以天線頂端為圓心往外擴張，朝 5:2 軸線的方向散開；連按波數越多、張得越開、傳得越遠。
// 每 10 次：電波先往天線收攏，再沿天線的兩條斜邊射出一道越來越寬的光束，大波前掃出畫面；C 轉一整圈、計數器反白。
// 50～450 宇宙回話：波前反方向收回來被 C 接住，標誌一震，台詞才出現。
// 每 100 次（充能）：接住訊號的瞬間，衝擊波從 C 掃過整個畫面，天線頂端多亮一道訊號弧（4 道滿格）。
// 第 500 次宇宙給出回答：一首歌（Never Gonna Give You Up，訪客自己點開，新分頁）；
//   同時聯絡區整塊由下往上換成深梅紫底、標誌反白，之後天線自己持續發送訊號——不會再變回去。
const sigBtn = document.querySelector('.signal-btn');
if (sigBtn) {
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
  let n = 0, combo = 0, last = 0, spin = null;

  // 標誌幾何（viewBox 座標）
  const VB = { x: 3.3, y: -49.2, w: 408.9 };
  const O = [200, 190];                       // C 的圓心
  const TIP = [297.9, -12.9];                 // 楔形上端面的中點：電波從這裡出發
  const AXIS = [2 / Math.sqrt(29), -5 / Math.sqrt(29)];   // 軸線 5:2，往右上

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
  const screen = ([ux, uy]) => {
    const r = sig.getBoundingClientRect();
    const k = r.width / VB.w;
    return { x: r.left + (ux - VB.x) * k, y: r.top + (uy - VB.y) * k, k };
  };

  // 電波：全部畫在一張和視窗一樣大的 canvas 上，沒有電波時移除。長度單位是 viewBox 座標
  //   波前 { from, to 半徑, w 粗細, half 半張角（度）, color, t0 開始時間, dur }
  //   光束 { beam: true, color, t0, dur, w 起點的寬 }
  const HEAD = Math.atan2(AXIS[1], AXIS[0]);
  const FLARE = 0.12;                         // 光束每前進 1 單位，單邊變寬多少（天線兩條斜邊的張開程度）
  const out = (p) => 1 - (1 - p) ** 2.4;
  let waves = [], pad = null;
  const paint = () => {
    const now = performance.now();
    waves = waves.filter((v) => now < v.t0 + v.dur);
    if (!waves.length) { pad.remove(); pad = null; return; }
    requestAnimationFrame(paint);
    const c = pad.getContext('2d');
    const W = innerWidth, H = innerHeight, ratio = Math.min(devicePixelRatio || 1, 2);
    if (pad.width !== Math.round(W * ratio) || pad.height !== Math.round(H * ratio)) {
      pad.width = Math.round(W * ratio); pad.height = Math.round(H * ratio);
      Object.assign(pad.style, { width: `${W}px`, height: `${H}px` });
    }
    const b = back.getBoundingClientRect();
    pad.style.transform = `translate(${-b.left}px, ${-b.top}px)`;
    const { x, y, k } = screen(TIP);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, pad.width, pad.height);
    c.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
    waves.forEach((v) => {
      const p = (now - v.t0) / v.dur;
      if (p < 0) return;
      if (v.beam) {                           // 先射到底，再往中線收細
        const far = Math.hypot(W, H) * out(Math.min(p / 0.4, 1));
        const thin = p < 0.4 ? 1 : (1 - (p - 0.4) / 0.6) ** 2;
        const start = -60 * k, flare = FLARE * thin * v.w / 70;   // 起點藏在天線後面，接縫才看不出來
        const near = v.w / 2 * k * thin + start * flare, wide = near + (far - start) * flare;
        c.save(); c.rotate(HEAD); c.fillStyle = v.color;
        c.beginPath(); c.moveTo(start, -near); c.lineTo(far, -wide); c.lineTo(far, wide); c.lineTo(start, near); c.fill();
        c.restore();
        return;
      }
      const inward = v.to < v.from;
      const e = inward ? p ** 1.8 : out(p);
      const half = v.half * Math.PI / 180;
      c.strokeStyle = v.color;
      c.lineWidth = Math.max(0.01, v.w * k * (inward ? Math.min(1, p * 3) : 1 - p ** 3));   // 不淡出，越遠越細直到消失
      c.beginPath();
      c.arc(0, 0, Math.max(0, (v.from + (v.to - v.from) * e) * k), HEAD - half, HEAD + half);
      c.stroke();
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
  const emit = (count, reach, half, delay = 0, w = 20) => {
    for (let i = 0; i < count; i += 1) {
      const dur = 900 + reach * 0.35, t = delay + i * 130, to = reach * (1 - i * 0.1);
      wave({ from: 14, to, w, half, color: pal[0], delay: t, dur },
        { from: 14, to: to * 0.86, w: 4, half: half * 0.8, color: pal[1], delay: t + 60, dur });
    }
  };

  // 接收：波前從遠處收回天線頂端，回傳最後一道到達的時間（ms）
  const receive = (count) => {
    for (let i = 0; i < count; i += 1) wave({ from: 620, to: 8, w: i % 2 ? 6 : 18, half: 46, color: pal[i % 2], delay: i * 120, dur: 800 });
    return 800 + (count - 1) * 120;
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
      // 最外圈比天線頂端高 29 個單位，home.css 的 --u 和說明文字的下緣都替它留了位置
      [20, 32, 44, 56].forEach((r, i) => {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        Object.entries({ d: arcPath(r), class: 'bar', fill: 'none', 'stroke-width': 7 }).forEach(([key, v]) => s.setAttribute(key, v));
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
    box.prepend(flood);
    pal = [PINK, PAPER, INK];
    if (still.matches) { box.classList.add('is-answered'); return; }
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
    if (still.matches) {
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
    const huge = parseFloat(getComputedStyle(count).fontSize) > 50;   // 手機的計數器本來就很大，放大的幅度收小
    const [pop, tap] = huge ? [1.35, 1.12] : [1.6, 1.25];
    count.animate(big
      ? [{ transform: `scale(${pop})`, background: PINK, color: PAPER }, { transform: `scale(${pop})`, background: PINK, color: PAPER, offset: 0.3 }, { transform: 'scale(1)', background: 'transparent', color: tone }]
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

    if (waves.length > 80) return;
    if (!big) {                               // 天線彈起的那一刻射出。單按兩道，連按最多五道
      emit(Math.min(2 + Math.floor(combo / 3), 5), 300 + combo * 45, 38 + combo * 1.6, 110);
      return;
    }
    // 光束中心條的顏色和當時的文字相反，字壓在上面才讀得到
    // 每 10 次：收攏 → 光束和大波前射出畫面，C 轉一整圈
    const FIRE = 240;
    [0, 70].forEach((delay) => wave({ from: 170, to: 10, w: 8, half: 60, color: pal[0], delay, dur: 200 }));
    wave({ beam: true, w: 70, color: pal[0], delay: FIRE, dur: 760 }, { beam: true, w: 16, color: pal[1] === PLUM ? PAPER : INK, delay: FIRE + 60, dur: 620 });
    emit(4, Math.max(900, Math.hypot(innerWidth, innerHeight) * 0.9 / screen(TIP).k), 58, FIRE, 34);
    // 圓環轉過文字時，文字後面墊一塊底色，把圓環挖開（和標誌本身的留白同一個做法）
    box.classList.add('is-spinning');
    spin = ring.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-360deg)' }],
      { duration: 900, delay: FIRE, easing: 'cubic-bezier(.5,0,.2,1)' });
    const mine = spin;
    spin.onfinish = () => { if (mine === spin) box.classList.remove('is-spinning'); };
  });
}

// ===== 彩蛋：鴿子 =====
// 連點頭像 3 次，一隻幾何鴿子從畫面底部點著頭走過去，中途停下來啄兩下。
// 點牠會「咕咕！」一聲飛走。（自介：和小動物相處良好，尤其是鴿子）
const avatar = document.querySelector('.about .avatar');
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
