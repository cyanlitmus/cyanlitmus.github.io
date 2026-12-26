// 全站共用：目前段落標示、乾淨網址、箭頭方塊、頁尾年份。首頁專用的在 home.js、signal.js、pigeon.js

const calm = matchMedia('(prefers-reduced-motion: reduce)');   // 訪客要求減少動態。其他腳本也用這一個

// ===== 目前段落（首頁、設計規範）：導覽列標出正在讀的那一段 =====
// 點選單時以點的那項為準，直到訪客自己捲動：頁尾附近同時看得到好幾段，單看位置會標錯
const navLinks = [...document.querySelectorAll('.nav-menu a[href^="#"]')];
const navTargets = navLinks.map((a) => document.querySelector(a.getAttribute('href')));
if (navLinks.length) {
  let picked = -1;
  const mark = () => {
    const y = innerHeight * 0.4;
    let now = picked;
    if (now < 0) navTargets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < y) now = i; });
    navLinks.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    picked = navLinks.findIndex((n) => n.getAttribute('href') === a.getAttribute('href'));
    mark();
  });
  ['wheel', 'touchmove', 'keydown'].forEach((t) => addEventListener(t, (e) => { if (e.key !== 'Enter') picked = -1; }, { passive: true }));
  addEventListener('scroll', mark, { passive: true });
  mark();
}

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
  const behavior = calm.matches ? 'instant' : 'smooth';
  if (id === 'top') scrollTo({ top: 0, behavior });
  else target.scrollIntoView({ behavior, block: 'start' });
  // 焦點跟著移過去，鍵盤與螢幕閱讀器使用者才不會留在原地
  if (!target.matches('a, button, input, textarea, select, [tabindex]')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});

addEventListener('load', () => {
  if (location.protocol === 'file:') return;   // 本機預覽不處理（資料夾路徑無法直接開）
  const path = location.pathname.replace(/index\.html$/, '');
  if (path !== location.pathname || location.hash) {
    setTimeout(() => history.replaceState(null, '', path + location.search), 0);
  }
});

// ===== 手機頁首的選單：預設收起，點開後往下展開成軸 =====
// 點選單外面或按 Esc 會收起。點連結時，等粉紅段在軸上滑到新的位置再收起。捲動不會收起，粉紅段跟著目前段落走
const navBtn = document.querySelector('.nav-btn');
const navMenu = document.getElementById('nav-menu');
if (navBtn && navMenu) {
  const nav = navBtn.closest('.nav');
  const list = navMenu.querySelector('ul');
  const phone = matchMedia('(max-width: 719px)');

  // 粉紅段的位置：對齊目前段落的文字
  const place = () => {
    const a = navMenu.querySelector('[aria-current]');
    const text = document.createRange();
    if (a) text.selectNodeContents(a);
    const t = text.getBoundingClientRect();
    list.style.setProperty('--x', `${a ? t.left - list.getBoundingClientRect().left : 0}px`);
    list.style.setProperty('--w', `${a ? t.width : 0}px`);
  };
  new MutationObserver(place).observe(list, { subtree: true, attributeFilter: ['aria-current'] });
  addEventListener('resize', place);
  place();

  // 展開：標頭的下緣線縮成按鈕那麼長 → 往兩側擴散 → 往下移，選單在線的上方露出來 → 粉紅段沿著軸長出來。
  // 收起是同一組動畫倒著播，中途改變主意也能從當下的位置折返
  const TOTAL = 560;
  let moves = [];
  const build = () => {
    const b = navBtn.getBoundingClientRect();
    const short = `inset(0 ${document.documentElement.clientWidth - b.right}px 0 ${b.left}px)`;
    const drop = navMenu.offsetHeight - 2;
    const ease = 'cubic-bezier(.7, 0, .2, 1)', soft = 'cubic-bezier(.3, 0, .1, 1)';
    const run = (el, frames, pseudoElement) => {
      const a = el.animate(frames, { duration: TOTAL, fill: 'both', ...(pseudoElement && { pseudoElement }) });
      a.pause();
      return a;
    };
    const grow = [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 100% 0 0)', offset: 0.74, easing: soft }, { clipPath: 'inset(0)' }];
    return [
      run(navMenu, [{ clipPath: 'inset(0 0px 0 0px)', easing: ease }, { clipPath: short, offset: 0.2 }, { clipPath: short, offset: 0.28, easing: ease }, { clipPath: 'inset(0 0px 0 0px)', offset: 0.7 }, { clipPath: 'inset(0 0px 0 0px)' }]),
      run(navMenu, [{ transform: `translateY(${-drop}px)` }, { transform: `translateY(${-drop}px)`, offset: 0.38, easing: ease }, { transform: 'none', offset: 0.84 }, { transform: 'none' }], '::after'),
      run(list, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 100% 0)', offset: 0.38, easing: ease }, { clipPath: 'inset(0)', offset: 0.84 }, { clipPath: 'inset(0)' }]),
      run(list, grow, '::before'),
    ];
  };
  const reset = () => { moves.forEach((a) => a.cancel()); moves = []; nav.classList.remove('is-axis'); };
  const toggle = (open) => {
    if (open === (navBtn.getAttribute('aria-expanded') === 'true')) return;
    navBtn.setAttribute('aria-expanded', String(open));
    navBtn.textContent = open ? '關閉' : '選單';
    if (open) nav.classList.add('is-axis');
    if (!moves.length) moves = build();
    moves.forEach((a) => {
      a.playbackRate = open ? 1 : -1.25;
      a.play();
      if (calm.matches) a.finish();
    });
    moves[0].onfinish = () => { if (navBtn.getAttribute('aria-expanded') !== 'true') reset(); };
  };
  let closing = 0;
  navBtn.addEventListener('click', () => toggle(navBtn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', (e) => {
    clearTimeout(closing);
    if (navBtn.contains(e.target)) return;
    if (!navMenu.contains(e.target)) toggle(false);
    else if (e.target.closest('a')) closing = setTimeout(toggle, 350, false);
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || navBtn.getAttribute('aria-expanded') !== 'true') return;
    toggle(false);
    navBtn.focus({ preventScroll: true });
  });
  phone.addEventListener('change', () => { toggle(false); reset(); });   // 轉成導軌時不留下任何動畫狀態
}

// ===== 箭頭方塊 =====
// 捲過半屏後出現在右下角，回到頁首。手機往下讀時收到畫面外，往上捲才出現，不擋內容
const fly = document.querySelector('.fly');
if (fly) {
  const phone = matchMedia('(max-width: 719px)');
  let lastY = scrollY, hidden = false;
  const place = (instant) => {
    const y = scrollY;
    if (y !== lastY) hidden = phone.matches && y > lastY;
    lastY = y;
    const shown = !hidden && y > innerHeight * 0.6;
    const size = parseFloat(getComputedStyle(fly).width), edge = phone.matches ? 12 : 0;
    fly.classList.toggle('is-moving', !instant);
    fly.style.setProperty('--fx', `${Math.round(document.documentElement.clientWidth - size - edge)}px`);
    fly.style.setProperty('--fy', `${Math.round(shown ? innerHeight - size - edge : innerHeight + 8)}px`);
    fly.inert = !shown;
    fly.classList.add('is-placed');
  };
  place(true);
  addEventListener('scroll', () => place(), { passive: true });
  addEventListener('resize', () => place(true));
}

// ===== Footer year =====
document.getElementById('year').textContent = new Date().getFullYear();
