// 全站共用：目前段落標示、乾淨網址、箭頭方塊、頁尾年份。首頁專用的在 home.js

// ===== 目前段落（首頁）：導覽列標出正在讀的那一段 =====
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
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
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

// ===== 手機頁首的選單：預設收起 =====
// 點連結、點選單外面或按 Esc 都會收起
const navBtn = document.querySelector('.nav-btn');
const navMenu = document.getElementById('nav-menu');
if (navBtn && navMenu) {
  const toggle = (open) => {
    navBtn.setAttribute('aria-expanded', String(open));
    navBtn.textContent = open ? '關閉' : '選單';
    navMenu.classList.toggle('is-open', open);
  };
  navBtn.addEventListener('click', () => toggle(navBtn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', (e) => { if (!navBtn.contains(e.target) && (e.target.closest('a') || !navMenu.contains(e.target))) toggle(false); });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !navMenu.classList.contains('is-open')) return;
    toggle(false);
    navBtn.focus();
  });
}

// ===== 箭頭方塊 =====
// 捲過半屏後出現在右下角，回到頁首。手機往下讀時收到畫面外，往上捲才出現，不擋內容
const fly = document.querySelector('.fly');
if (fly) {
  const phone = matchMedia('(max-width: 719px)');
  let lastY = scrollY, hidden = false;
  const place = (still) => {
    const y = scrollY;
    if (y !== lastY) hidden = phone.matches && y > lastY;
    lastY = y;
    const shown = !hidden && y > innerHeight * 0.6;
    const size = parseFloat(getComputedStyle(fly).width), edge = phone.matches ? 12 : 0;
    fly.classList.toggle('is-moving', !still);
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
