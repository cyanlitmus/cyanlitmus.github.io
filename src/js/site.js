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

// ===== 手機頁首的選單：預設收起，點開後往下展開成軸 =====
// 點選單外面或按 Esc 會收起。點連結時，等粉紅段在軸上滑到新的位置再收起。捲動不會收起，粉紅段跟著目前段落走
(() => {
  const button = document.querySelector(".nav-button");
  const panel = document.getElementById("nav-menu");
  if (!button || !panel) {
    return;
  }
  const nav = button.closest(".nav");
  const list = panel.querySelector("ul");
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  // 粉紅段的位置：對齊目前段落的文字。沒有目前段落時縮到最左邊
  const updateIndicator = () => {
    const current = panel.querySelector("[aria-current]");
    let x = 0;
    let width = 0;

    if (current) {
      const range = document.createRange();
      range.selectNodeContents(current);
      const text = range.getBoundingClientRect();
      x = text.left - list.getBoundingClientRect().left;
      width = text.width;
    }

    list.style.setProperty("--nav-indicator-position-x", `${x}px`);
    list.style.setProperty("--nav-indicator-width", `${width}px`);
  };

  new MutationObserver(updateIndicator).observe(list, {
    subtree: true,
    attributeFilter: ["aria-current"],
  });
  addEventListener("resize", updateIndicator);
  updateIndicator();

  // 展開：標頭的下緣線縮成按鈕那麼長 → 往兩側擴散 → 往下移，選單在線的上方露出來 → 粉紅段沿著軸長出來。
  // 收起是展開的倒放：粉紅段縮回 → 線把選單帶回標頭 → 縮成按鈕那麼長 → 擴散回整條。
  // 另外寫一組而不直接倒著播：展開時擴散和下移是重疊的，倒過來會在選單收完以前就切掉文字。
  // 還沒播完就反悔，從當下的位置折返
  const DURATION_MS = 420; // 展開、收起一樣長
  const LINE_WIDTH = 2; // 軸線的粗細（px），和 site.css 相同

  // 動畫會停留的幾個位置，依當下的版面計算
  const getKeyframeStops = () => {
    const { left, right } = button.getBoundingClientRect();
    const overlap = nav.clientHeight - panel.offsetTop; // 選單往上疊進標頭多少
    return {
      lineFull: "inset(0 0px 0 0px)",
      // 和按鈕一樣長
      lineShort: `inset(0 ${document.documentElement.clientWidth - right}px 0 ${left}px)`,
      // 軸線在選單的最下面，先抬回標頭的下緣
      lineRaised: `translateY(${overlap + LINE_WIDTH - panel.offsetHeight}px)`,
      listTucked: `inset(0 0 calc(100% - ${overlap}px) 0)`, // 項目收在標頭的下緣以上，那一段沒有字
    };
  };

  const createAnimations = (isOpening) => {
    const { lineFull, lineShort, lineRaised, listTucked } = getKeyframeStops();

    const createAnimation = (element, keyframes, pseudoElement) => {
      const animation = element.animate(keyframes, {
        duration: DURATION_MS,
        fill: "both",
        ...(pseudoElement && { pseudoElement }),
      });

      animation.pause();
      return animation;
    };

    if (!isOpening) {
      return [
        // 選單收完，線才縮短，再擴散
        createAnimation(panel, [
          { clipPath: lineFull },
          { clipPath: lineFull, offset: 0.5, easing: EASING_STANDARD },
          { clipPath: lineShort, offset: 0.74 },
          { clipPath: lineShort, offset: 0.8, easing: EASING_STANDARD },
          { clipPath: lineFull },
        ]),
        // 線和選單的下緣用同樣的時間與曲線，才會一起走
        createAnimation(
          panel,
          [
            { transform: "none" },
            { transform: "none", offset: 0.12, easing: EASING_STANDARD },
            { transform: lineRaised, offset: 0.5 },
            { transform: lineRaised },
          ],
          "::after",
        ),
        createAnimation(list, [
          { clipPath: "inset(0)" },
          { clipPath: "inset(0)", offset: 0.12, easing: EASING_STANDARD },
          { clipPath: listTucked, offset: 0.5 },
          { clipPath: listTucked },
        ]),
        createAnimation(
          list,
          [
            { clipPath: "inset(0)", easing: EASING_ACCELERATE },
            { clipPath: "inset(0 100% 0 0)", offset: 0.18 },
            { clipPath: "inset(0 100% 0 0)" },
          ],
          "::before",
        ),
      ];
    }

    return [
      // 線縮短，再擴散
      createAnimation(panel, [
        { clipPath: lineFull, easing: EASING_STANDARD },
        { clipPath: lineShort, offset: 0.2 },
        { clipPath: lineShort, offset: 0.28, easing: EASING_STANDARD },
        { clipPath: lineFull, offset: 0.7 },
        { clipPath: lineFull },
      ]),
      // 線往下移，項目跟著露出來
      createAnimation(
        panel,
        [
          { transform: lineRaised },
          { transform: lineRaised, offset: 0.38, easing: EASING_STANDARD },
          { transform: "none", offset: 0.84 },
          { transform: "none" },
        ],
        "::after",
      ),
      createAnimation(list, [
        { clipPath: listTucked },
        { clipPath: listTucked, offset: 0.38, easing: EASING_STANDARD },
        { clipPath: "inset(0)", offset: 0.84 },
        { clipPath: "inset(0)" },
      ]),
      // 粉紅段
      createAnimation(
        list,
        [
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 100% 0 0)", offset: 0.74, easing: EASING_DECELERATE },
          { clipPath: "inset(0)" },
        ],
        "::before",
      ),
    ];
  };

  let animations = [];
  let isOpeningSet = true; // 目前這一組是展開的，還是收起的
  // 讓選單現身，換上這個方向的動畫。還在播的不換，直接折返
  const prepare = (shouldOpen) => {
    nav.classList.add("is-open");
    if (animations.some((animation) => animation.playState === "running")) {
      return;
    }
    animations.forEach((animation) => animation.cancel());
    isOpeningSet = shouldOpen;
    animations = createAnimations(shouldOpen);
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
    prepare(shouldOpen);
    animations.forEach((animation) => {
      animation.playbackRate = shouldOpen === isOpeningSet ? 1 : -1;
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
