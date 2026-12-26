// 首頁：開場、作品名冊、進場、稱號、複製信箱。電波玩具在 signal.js，鴿子在 pigeon.js
// calm（訪客是否要求減少動態）由 main.js 提供

// ===== 開場動畫 =====
// 捲動不會打斷。封面離開畫面（或一載入就在頁面下方）時先暫停，捲回來再接著播。
// 點按或按 Tab 代表訪客要開始操作，直接完成
{
  const root = document.documentElement;
  const cover = document.querySelector('.first');
  const seen = new IntersectionObserver((entries) => {
    root.classList.toggle('is-held', entries.at(-1).intersectionRatio < 0.25);
  }, { threshold: 0.25 });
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
  const targets = '.hero-art img, .slim-art img, .hero-name .zh, .slim-zh';
  let art = 0, name = 0, last = 0;
  document.addEventListener('click', (e) => {
    const onControl = e.target.closest('a, button');
    const hit = !onControl && document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.matches(targets));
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

// ===== 遊戲名稱：預設字級剛好讓 eraTCL 撐滿欄寬，其他名稱依實際長度縮放；中文太長時排成兩行 =====
const gameTitles = [...document.querySelectorAll('.games h3')];
const fitTitles = () => gameTitles.forEach((h) => {
  if (!h.offsetParent) return;   // 沒顯示的作品量不到寬度，等切換到它時再量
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

// ===== 作品名冊（遊戲、小說共用；舞台一次放一部，預設第一部） =====
// 沒有 JS 時，名冊是跳到各作品的目錄，作品依序列出
document.querySelectorAll('[data-roster]').forEach((box) => {
  box.classList.add('is-live');
  const list = box.querySelector('.roster');
  if (!list) { box.querySelector('.work').classList.add('is-on'); return; }   // 只有一部

  // 目錄連結的 href 要對得上作品 id。對不上的那格略過（主控台提示），不讓單一錯字連帶讓整支程式停擺
  const workOf = (cell) => document.getElementById(cell.getAttribute('href').slice(1));
  const cells = [...list.querySelectorAll('.cell')].filter((cell) => {
    if (workOf(cell)) return true;
    console.warn('作品名冊：找不到作品', cell.getAttribute('href'));
    return false;
  });
  const works = cells.map(workOf);
  list.setAttribute('role', 'tablist');
  cells.forEach((c, i) => {
    c.setAttribute('role', 'tab');
    c.setAttribute('aria-controls', works[i].id);
    works[i].setAttribute('role', 'tabpanel');
    works[i].setAttribute('aria-label', c.getAttribute('aria-label'));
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
    fitTitles();
    if (instant) return;
    box.classList.remove('is-swapping');
    void box.offsetWidth;   // 先讓瀏覽器套用移除，同一個動畫才會從頭播
    box.classList.add('is-swapping');
  };
  cells.forEach((c, i) => c.addEventListener('click', (e) => { e.preventDefault(); select(i); }));
  list.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;   // Alt＋← 是瀏覽器的上一頁，不要攔下來
    const i = cells.indexOf(document.activeElement), n = cells.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    select(to, { focus: true });
  });
  select(0, { instant: true });
});

// ===== 遊戲、小說、關於、聯絡的進場 =====
// 第一次捲到畫面中間才播，離開就暫停，捲回來接著播。在這一段點按或把焦點移進來，立刻完成。
// 樣式（is-entering 進場中、is-waiting 暫停）由這裡加上，程式沒有執行時內容照常顯示
if (!calm.matches) {
  const sections = [...document.querySelectorAll('.games, .novels, .about, .contact')].map(enterOnScroll);

  // 點頁內連結時，等捲到定位才開演：路過的段落不會先播掉，抵達的段落從頭播。
  // 位置連續兩次沒變就算到了（不是每個瀏覽器都有 scrollend）
  let timer = 0;
  const hold = (on) => sections.forEach((section) => section.hold(on));
  const land = () => { clearTimeout(timer); hold(false); };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('a[href^="#"]:not([role="tab"])')) return;
    hold(true);
    let y = scrollY;
    const check = () => {
      if (scrollY === y) { land(); return; }
      y = scrollY;
      timer = setTimeout(check, 120);
    };
    clearTimeout(timer);
    timer = setTimeout(check, 300);
  });
  addEventListener('scrollend', land);
}

function enterOnScroll(box) {
  const cover = box.querySelector('.is-on .cover img');
  const level = box.querySelector('.level b');   // 只有「關於」有
  const levelText = level && level.textContent;
  let ready = false, inView = false, held = false;   // 封面載好、在畫面中間、還在往頁內連結的目標捲動
  let playing = false, started = false, finished = false;
  const clock = new Animation(new KeyframeEffect(null, null, Infinity));   // 這一段已經播了多久，跟著段落一起暫停
  // 段落裡位置較低的部分，等自己的中線進到畫面才播。手機的段落比畫面高，只看整段的話，這些會在畫面外就播完
  const parts = [...box.querySelectorAll('.bio, .titles, .gear, .skills, .loot, .mail, .contact-acts, .contact-note, .launcher')];

  const update = () => {
    if (finished) return;
    playing = ready && inView && !held;
    box.classList.toggle('is-waiting', !playing);
    if (!playing) { clock.pause(); return; }
    clock.play();
    if (!started) {
      started = true;
      const motions = box.getAnimations({ subtree: true }).map((a) => a.finished);
      if (level) motions.push(countUp(level, clock, () => finished));
      Promise.allSettled(motions).then(finish);   // 手機中途轉向會取消一部分動畫，其餘播完後一樣要收尾
    }
    startParts();
  };
  // 剛捲到的部分開播：還沒輪到它，就跟上整段的時間；已經過了，就從它的第一個動作播起。同時捲到的維持先後順序。
  // 位置自己量：IntersectionObserver 會扣掉裁切的範圍，進場前被遮罩藏住的部分對它來說永遠看不到
  const startParts = () => {
    if (!playing) return;
    const due = parts.filter((part) => {
      const { top, bottom } = part.getBoundingClientRect();
      const center = (top + bottom) / 2;
      return part.classList.contains('is-waiting') && center > 0 && center < innerHeight;
    });
    const motions = due.flatMap((part) => part.getAnimations({ subtree: true }));
    const turn = Math.min(...motions.map((a) => a.effect.getTiming().delay));
    motions.forEach((a) => { a.currentTime = Math.min(clock.currentTime, turn); });
    due.forEach((part) => part.classList.remove('is-waiting'));
  };
  const finish = () => {
    finished = true;
    if (level) { level.textContent = levelText; level.style.minWidth = ''; }
    box.classList.remove('is-entering', 'is-waiting');
    parts.forEach((part) => part.classList.remove('is-waiting'));
    clock.cancel();
    middle.disconnect();
    near.disconnect();
    removeEventListener('scroll', startParts);
    removeEventListener('resize', startParts);
    box.removeEventListener('click', finish, true);
    box.removeEventListener('focusin', onFocus);
  };
  const onFocus = (e) => { if (e.target !== box) finish(); };   // 點頁內連結時，焦點會移到段落本身，不算訪客在操作

  const middle = new IntersectionObserver((entries) => {
    inView = entries.at(-1).isIntersecting;
    update();
  }, { rootMargin: '-25% 0px' });
  // 封面是延遲載入，而且一開始被裁切藏住，瀏覽器可能不會去抓。快捲到時主動載入，載好（或等滿 0.8 秒）才開演
  const near = new IntersectionObserver(async (entries) => {
    if (!entries.at(-1).isIntersecting) return;
    near.disconnect();
    if (cover) {
      cover.loading = 'eager';
      await Promise.race([cover.decode().catch(() => {}), new Promise((r) => setTimeout(r, 800))]);
    }
    ready = true;
    update();
  }, { rootMargin: '100% 0px' });

  box.classList.add('is-entering', 'is-waiting');
  parts.forEach((part) => part.classList.add('is-waiting'));
  middle.observe(box);
  near.observe(box);
  addEventListener('scroll', startParts, { passive: true });
  addEventListener('resize', startParts);
  box.addEventListener('click', finish, true);   // 捕獲階段：要比名冊格子自己的點擊先執行，切換動畫才不會和進場疊在一起
  box.addEventListener('focusin', onFocus);
  return { hold: (on) => { held = on; update(); } };
}

// 關於的等級從 1 數到 Lv. 後面的數字。慢、快、慢：開頭和最後幾級看得清楚，中間連跳
function countUp(el, clock, isCancelled) {
  const DELAY = 300, DURATION = 1700;   // 字先長出來，再開始數
  const text = el.textContent;
  const max = parseInt(text.replace(/\D/g, ''), 10);
  el.style.minWidth = `${el.getBoundingClientRect().width}px`;   // 寬度先固定，旁邊的字才不會跟著動
  return new Promise((resolve) => {
    const step = () => {
      if (isCancelled()) return;
      const p = Math.max(0, Math.min((clock.currentTime - DELAY) / DURATION, 1));
      const eased = p < 0.5 ? 4 * p ** 3 : 1 - 4 * (1 - p) ** 3;
      el.textContent = text.replace(/\d+/, Math.floor(1 + (max - 1) * eased));   // 捨去小數：p 到 1 才升到最後一級
      if (p < 1) { requestAnimationFrame(step); return; }
      el.style.minWidth = '';
      resolve();
    };
    requestAnimationFrame(step);
  });
}

// ===== 關於：稱號，選一個看說明 =====
{
  const chips = [...document.querySelectorAll('.chip')];
  const choose = (picked) => chips.forEach((chip) => {
    const on = chip === picked;
    chip.setAttribute('aria-pressed', String(on));
    document.getElementById(chip.getAttribute('aria-controls')).classList.toggle('is-on', on);
  });
  chips.forEach((chip) => chip.addEventListener('click', () => choose(chip)));
}

// ===== 聯絡區的高度：和開發技能色帶、頁尾合起來是一屏 =====
// 字型載入、視窗縮放都會改變色帶和頁尾的高度，所以直接盯著它們。矮視窗只縮色帶的內距，要看 border-box 才會發現
{
  const contact = document.querySelector('.contact');
  const below = [document.querySelector('.dev-band'), document.querySelector('.foot')];
  const measure = () => {
    const tail = below.reduce((sum, el) => sum + el.offsetHeight, 0);
    contact.style.setProperty('--tail', `${tail}px`);
  };
  measure();
  const watch = new ResizeObserver(measure);
  below.forEach((el) => watch.observe(el, { box: 'border-box' }));
}

// ===== 複製信箱：瀏覽器不允許寫入剪貼簿時，改成選取信箱讓訪客自己複製 =====
{
  const copy = document.querySelector('.copy');
  const mail = document.querySelector('.mail');
  const label = copy.textContent;
  let timer = 0;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(mail.textContent);
      copy.textContent = '已複製';
    } catch {
      getSelection().selectAllChildren(mail);
      copy.textContent = '已選取信箱';
    }
    copy.classList.add('is-done');
    clearTimeout(timer);
    timer = setTimeout(() => { copy.textContent = label; copy.classList.remove('is-done'); }, 2000);
  });
}
