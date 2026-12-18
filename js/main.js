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

  const select = (i, focus) => {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    });
    if (focus) tabs[i].focus();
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
  select(0);
});

// ===== Footer year =====
document.getElementById('year').textContent = new Date().getFullYear();
