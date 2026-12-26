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

// ===== 箭頭方塊 =====
// 首頁在首屏時：向下，停在斜線腳下（手機在正中央）。捲動後：移到右下角，向上「回到頁首」。
// 手機往下讀時收到畫面外，往上捲才出現，不擋內容
const fly = document.querySelector('.fly');
if (fly) {
  const down = fly.dataset.down;             // 只有首頁有：首屏箭頭要去的段落
  const hero = down && document.querySelector('.hero');
  const label = fly.getAttribute('aria-label');
  const phone = matchMedia('(max-width: 719px)');
  let lastY = scrollY, hidden = false;

  // 斜線底端的中心與底部的距離：都是 CSS 算出來的，用一個看不見的元素量實際寬度
  const measure = (value) => {
    const probe = document.createElement('i');
    probe.style.cssText = `position:absolute;visibility:hidden;width:${value}`;
    hero.append(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  };
  let foot = { x: 0, y: 0 };
  const layout = () => {
    if (!hero) return;
    const r = hero.getBoundingClientRect(), size = parseFloat(getComputedStyle(fly).width);
    foot = phone.matches
      ? { x: (document.documentElement.clientWidth - size) / 2, y: r.height + r.top + scrollY - 37 }
      : { x: r.left + measure('calc(var(--x) - var(--bw) / 2)') - size / 2 + size * 0.2, y: r.height - size - measure('var(--foot, 0px)') };
  };

  const place = (still) => {
    const y = scrollY, atTop = y <= 40;
    if (y !== lastY) hidden = !atTop && phone.matches && (y > lastY ? y > innerHeight * 0.5 || hidden : false);
    lastY = y;
    const isDown = !!hero && atTop;
    const shown = isDown || (hero ? !hidden : !hidden && y > innerHeight * 0.6);
    fly.classList.toggle('is-moving', !still);
    fly.classList.toggle('is-down', isDown);
    const size = parseFloat(getComputedStyle(fly).width), edge = phone.matches ? 12 : 0;
    const x = isDown ? foot.x : document.documentElement.clientWidth - size - edge;
    const top = isDown ? foot.y : shown ? innerHeight - size - edge : innerHeight + 8;
    fly.style.setProperty('--fx', `${Math.round(x)}px`);
    fly.style.setProperty('--fy', `${Math.round(top)}px`);
    fly.href = isDown ? down : '#top';
    fly.setAttribute('aria-label', isDown ? '往下看作品' : label);
    fly.inert = !shown;
    fly.classList.add('is-placed');
  };
  layout();
  place(true);
  addEventListener('scroll', () => place(), { passive: true });
  addEventListener('resize', () => { layout(); place(true); });
}

// ===== Footer year =====
document.getElementById('year').textContent = new Date().getFullYear();
