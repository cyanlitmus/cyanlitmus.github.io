// 全站共用：目前段落標示、乾淨網址、手機選單、箭頭方塊、頁尾年份。首頁專用的在 home/

const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)"); // 訪客要求減少動態。其他腳本也用這一個
const phoneQuery = matchMedia("(max-width: 719px)"); // 手機版面。和 CSS 的斷點相同
// 動畫曲線讀 tokens.css 的變數。其他腳本也用這一組
const [EASING_STANDARD, EASING_GRADUAL, EASING_DECELERATE, EASING_ACCELERATE] = [
  "--easing-standard",
  "--easing-gradual",
  "--easing-decelerate",
  "--easing-accelerate",
].map((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim());
// 按著這些鍵點連結是開新分頁或下載，這一頁不會動
const hasModifierKey = (event) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

// ===== 目前段落（首頁、設計規範）：導覽列標出正在讀的那一段 =====
// 點選單時以點的那項為準，直到訪客自己捲動：頁尾附近同時看得到好幾段，單看位置會標錯
const navLinks = [...document.querySelectorAll('.nav-menu a[href^="#"]')];
const navTargets = navLinks.map((link) => document.querySelector(link.getAttribute("href")));
if (navLinks.length) {
  let selectedIndex = -1;
  let activeIndex = -1; // 點選的、目前標出的是第幾項。-1：沒有
  const updateActiveLink = () => {
    const readingLine = innerHeight * 0.4; // 段落的上緣高過這條線，就算正在讀
    let currentIndex = selectedIndex;
    if (currentIndex < 0) {
      navTargets.forEach((target, i) => {
        if (target && target.getBoundingClientRect().top < readingLine) {
          currentIndex = i;
        }
      });
    }

    if (currentIndex === activeIndex) {
      return;
    }
    navLinks[activeIndex]?.removeAttribute("aria-current");
    navLinks[currentIndex]?.setAttribute("aria-current", "true");
    activeIndex = currentIndex;
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || hasModifierKey(event)) {
      return;
    }
    selectedIndex = navLinks.findIndex(
      (navLink) => navLink.getAttribute("href") === link.getAttribute("href"),
    );
    updateActiveLink();
  });

  // pointerdown：拖捲軸時只有這個事件。Enter 是在點連結，不算捲動
  const clearSelection = (event) => {
    if (event.key !== "Enter") {
      selectedIndex = -1;
    }
  };

  ["wheel", "touchmove", "pointerdown", "keydown"].forEach((type) =>
    addEventListener(type, clearSelection, { passive: true }),
  );

  ["scroll", "resize"].forEach((type) =>
    addEventListener(type, updateActiveLink, { passive: true }),
  );
  updateActiveLink();
}

// ===== 乾淨網址 =====
// 頁內 # 連結：攔下點擊，平滑捲動到目標，網址不加 #xxx。
// 從別頁帶 # 進來（例如開發技能頁的「小說」），或網址是 /index.html 時，載入後把網址整理成乾淨的樣子。
// 直接貼上 …/#novels 依然有效：瀏覽器會先跳到該段，之後才清掉網址。
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || hasModifierKey(event)) {
    return;
  }
  const id = link.getAttribute("href").slice(1);
  const target = id && document.getElementById(id);
  if (!target) {
    return;
  }
  event.preventDefault();
  const behavior = reducedMotionQuery.matches ? "instant" : "smooth";
  if (id === "top") {
    scrollTo({ top: 0, behavior });
  } else {
    target.scrollIntoView({ behavior, block: "start" });
  }

  // 焦點跟著移過去，鍵盤與螢幕閱讀器使用者才不會留在原地
  if (!target.matches("a, button, input, textarea, select, [tabindex]")) {
    target.setAttribute("tabindex", "-1");
  }

  target.focus({ preventScroll: true });
});

addEventListener("load", () => {
  // 本機預覽不處理（資料夾路徑無法直接開）
  if (location.protocol === "file:") {
    return;
  }
  const path = location.pathname.replace(/index\.html$/, "");
  if (path !== location.pathname || location.hash) {
    setTimeout(() => history.replaceState(null, "", path + location.search), 0);
  }
});

// ===== 手機頁首的選單：預設收起，點開後按鈕往左拉長成一條黑鍵，不超出頁首 =====
// 點選單外面或按 Esc 會收起。點連結時，等粉紅色塊滑到新的位置再收起。捲動不會收起，色塊跟著目前段落走
(() => {
  const button = document.querySelector(".nav-button");
  const panel = document.getElementById("nav-menu");
  if (!button || !panel) {
    return;
  }
  const nav = button.closest(".nav");
  const list = panel.querySelector("ul");
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  // 粉紅色塊的位置：填滿目前段落那一格。沒有目前段落時寬度是 0
  const updateIndicator = () => {
    const current = panel.querySelector("[aria-current]");
    let x = 0;
    let width = 0;

    if (current) {
      const cell = current.parentElement.getBoundingClientRect();
      x = cell.left - list.getBoundingClientRect().left;
      width = cell.width;
    }

    list.style.setProperty("--nav-indicator-position-x", `${x}px`);
    list.style.setProperty("--nav-indicator-width", `${width}px`);
  };

  new MutationObserver(updateIndicator).observe(list, {
    subtree: true,
    attributeFilter: ["aria-current"],
  });
  // 視窗改變、字體載入後名字變寬，格子都會移動
  new ResizeObserver(updateIndicator).observe(list);

  // 展開：圖示亮玫瑰粉，頁首的黑線縮到它下方 → 圖示中間打開成黑色方塊 → 往左拉長，黑線一起畫回來
  // → 每一項從右到左升起 → 玫瑰粉掃進目前段落。
  // 收起是同一組動畫倒著播，中途改變主意也能從當下的位置折返。所以第一格要和收起時的畫面完全相同
  const OPEN_DURATION_MS = 640; // 展開的長度（ms）
  const CLOSE_PLAYBACK_RATE = 1.7; // 收起快一點
  const ITEM_OFFSETS = [0.51, 0.53, 0.56, 0.59, 0.64]; // 黑鍵的左緣經過每一格的時間，從右邊數起
  const ITEM_DURATION = 0.24;

  const createAnimations = () => {
    const { left, right } = button.getBoundingClientRect();
    const barStyle = getComputedStyle(panel, "::before");
    const barSize = parseFloat(barStyle.height);
    const barWidth = parseFloat(barStyle.width);

    const lineFull = "inset(0 0px 0 0px)";
    // 和叉號那一格一樣寬
    const lineShort = `inset(0 ${document.documentElement.clientWidth - right}px 0 ${right - barSize}px)`;
    const barClosed = `inset(49% 0 49% ${barWidth - barSize}px)`;
    const barSquare = `inset(0 0 0 ${barWidth - barSize}px)`;
    const barFull = "inset(0 0 0 0px)";
    const iconShift = `${right - barSize / 2 - (left + right) / 2}px`; // 圖示移到那一格的正中間
    const itemHidden = "inset(100% 0 0)";
    const itemShown = "inset(-14px 0)"; // 往外留 14px，不要裁掉點按範圍

    const primary = "var(--color-text-primary)";
    const accent = "var(--color-text-accent)";
    const inverse = "var(--color-text-inverse)";

    const createAnimation = (element, keyframes, pseudoElement) => {
      const animation = element.animate(keyframes, {
        duration: OPEN_DURATION_MS,
        fill: "both",
        ...(pseudoElement && { pseudoElement }),
      });

      animation.pause();
      return animation;
    };

    const current = panel.querySelector("[aria-current]");

    return [
      // 頁首的黑線
      createAnimation(
        nav,
        [
          { clipPath: lineFull, easing: EASING_STANDARD },
          { clipPath: lineShort, offset: 0.26 },
          { clipPath: lineShort, offset: 0.34, easing: EASING_STANDARD },
          { clipPath: lineFull, offset: 0.8 },
          { clipPath: lineFull },
        ],
        "::after",
      ),
      // 黑鍵
      createAnimation(
        panel,
        [
          { clipPath: barClosed, opacity: 0, easing: "step-end" },
          { clipPath: barClosed, opacity: 1, offset: 0.1, easing: EASING_DECELERATE },
          { clipPath: barSquare, opacity: 1, offset: 0.32, easing: EASING_STANDARD },
          { clipPath: barFull, opacity: 1, offset: 0.8 },
          { clipPath: barFull, opacity: 1 },
        ],
        "::before",
      ),
      // 圖示
      createAnimation(button, [
        { color: primary },
        { color: accent, offset: 0.08 },
        { color: accent, offset: 0.5 },
        { color: inverse, offset: 0.7 },
        { color: inverse },
      ]),
      createAnimation(button.querySelector("svg"), [
        { translate: "0px", easing: EASING_STANDARD },
        { translate: iconShift, offset: 0.3 },
        { translate: iconShift },
      ]),
      // 選單的項目
      ...[...list.children].reverse().map((item, i) => {
        const offset = ITEM_OFFSETS[Math.min(i, ITEM_OFFSETS.length - 1)];
        return createAnimation(item, [
          { clipPath: itemHidden },
          { clipPath: itemHidden, offset, easing: EASING_DECELERATE },
          { clipPath: itemShown, offset: offset + ITEM_DURATION },
          { clipPath: itemShown },
        ]);
      }),
      // 目前段落的色塊
      createAnimation(
        list,
        [
          { clipPath: "inset(0 0 0 100%)" },
          { clipPath: "inset(0 0 0 100%)", offset: 0.68, easing: EASING_DECELERATE },
          { clipPath: "inset(0)" },
        ],
        "::before",
      ),
      // 色塊掃到之前，字在黑底上要是白的。最後一格不寫顏色，之後換段落時才會跟著樣式變
      ...(current
        ? [
            createAnimation(current, [
              { color: inverse },
              { color: inverse, offset: 0.76, easing: "step-start" },
              {},
            ]),
          ]
        : []),
    ];
  };

  let animations = [];
  // 讓選單現身，動畫停在還沒展開的那一格
  const show = () => {
    nav.classList.add("is-open");
    if (animations.length) {
      return;
    }
    animations = createAnimations();
    animations[0].onfinish = () => {
      if (!isOpen()) {
        hide();
      }
    };
  };

  // 選單消失，不留下任何動畫狀態
  const hide = () => {
    animations.forEach((animation) => animation.cancel());
    animations = [];
    nav.classList.remove("is-open");
  };

  const setOpen = (shouldOpen) => {
    if (shouldOpen === isOpen()) {
      return;
    }
    button.setAttribute("aria-expanded", String(shouldOpen));
    show();
    animations.forEach((animation) => {
      animation.playbackRate = shouldOpen ? 1 : -CLOSE_PLAYBACK_RATE;
      animation.play();
      if (reducedMotionQuery.matches) {
        animation.finish();
      }
    });
  };

  let closeTimer = 0;
  button.addEventListener("click", () => setOpen(!isOpen()));
  document.addEventListener("click", (event) => {
    clearTimeout(closeTimer);
    if (button.contains(event.target)) {
      return;
    }
    if (!panel.contains(event.target)) {
      setOpen(false);
    } else if (event.target.closest("a")) {
      closeTimer = setTimeout(() => setOpen(false), 350);
    }
  });

  addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isOpen()) {
      return;
    }
    setOpen(false);
    button.focus({ preventScroll: true });
  });

  // 轉成導軌時收乾淨
  phoneQuery.addEventListener("change", () => {
    setOpen(false);
    hide();
  });
})();

// ===== 箭頭方塊 =====
// 捲過約六成的畫面高後出現在右下角，回到頁首。手機往下讀時收到畫面外，往上捲才出現，不擋內容
const backToTop = document.querySelector(".back-to-top");
if (backToTop) {
  let lastY = scrollY;
  let isHidden = false;
  const updatePosition = (isInstant) => {
    const y = scrollY;
    if (y !== lastY) {
      isHidden = phoneQuery.matches && y > lastY;
    }
    lastY = y;
    const isShown = !isHidden && y > innerHeight * 0.6;
    const size = parseFloat(getComputedStyle(backToTop).width);
    const edgeOffset = phoneQuery.matches ? 12 : 0; // 手機離畫面邊緣 12px，其他貼齊
    backToTop.classList.toggle("is-moving", !isInstant);
    backToTop.style.setProperty(
      "--back-to-top-position-x",
      `${Math.round(document.documentElement.clientWidth - size - edgeOffset)}px`,
    );

    backToTop.style.setProperty(
      "--back-to-top-position-y",
      `${Math.round(isShown ? innerHeight - size - edgeOffset : innerHeight + 8)}px`,
    );

    backToTop.inert = !isShown;
    backToTop.classList.add("is-placed");
  };

  updatePosition(true);
  addEventListener("scroll", () => updatePosition(), { passive: true });
  addEventListener("resize", () => updatePosition(true));
}

// ===== 頁尾年份 =====
document.getElementById("year").textContent = new Date().getFullYear();
