// 全站共用：目前段落標示、乾淨網址、手機選單、箭頭方塊、頁尾年份。首頁專用的在 home/

const calm = matchMedia("(prefers-reduced-motion: reduce)"); // 訪客要求減少動態。其他腳本也用這一個
const phone = matchMedia("(max-width: 719px)"); // 手機版面。和 CSS 的斷點相同
// 按著這些鍵點連結是開新分頁或下載，這一頁不會動
const opensElsewhere = (e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

// ===== 目前段落（首頁、設計規範）：導覽列標出正在讀的那一段 =====
// 點選單時以點的那項為準，直到訪客自己捲動：頁尾附近同時看得到好幾段，單看位置會標錯
const navLinks = [...document.querySelectorAll('.nav-menu a[href^="#"]')];
const navTargets = navLinks.map((a) => document.querySelector(a.getAttribute("href")));
if (navLinks.length) {
  let picked = -1;
  let marked = -1; // 點選的、目前標出的是第幾項。-1：沒有
  const mark = () => {
    const line = innerHeight * 0.4; // 段落的上緣高過這條線，就算正在讀
    let now = picked;
    if (now < 0) {
      navTargets.forEach((t, i) => {
        if (t && t.getBoundingClientRect().top < line) {
          now = i;
        }
      });
    }

    if (now === marked) {
      return;
    }
    navLinks[marked]?.removeAttribute("aria-current");
    navLinks[now]?.setAttribute("aria-current", "true");
    marked = now;
  };

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || opensElsewhere(e)) {
      return;
    }
    picked = navLinks.findIndex((n) => n.getAttribute("href") === a.getAttribute("href"));
    mark();
  });

  // pointerdown：拖捲軸時只有這個事件。Enter 是在點連結，不算捲動
  const release = (e) => {
    if (e.key !== "Enter") {
      picked = -1;
    }
  };

  ["wheel", "touchmove", "pointerdown", "keydown"].forEach((t) =>
    addEventListener(t, release, { passive: true }),
  );

  ["scroll", "resize"].forEach((t) => addEventListener(t, mark, { passive: true }));
  mark();
}

// ===== 乾淨網址 =====
// 頁內 # 連結：攔下點擊，平滑捲動到目標，網址不加 #xxx。
// 從別頁帶 # 進來（例如開發技能頁的「小說」），或網址是 /index.html 時，載入後把網址整理成乾淨的樣子。
// 直接貼上 …/#novels 依然有效：瀏覽器會先跳到該段，之後才清掉網址。
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button !== 0 || opensElsewhere(e)) {
    return;
  }
  const id = a.getAttribute("href").slice(1);
  const target = id && document.getElementById(id);
  if (!target) {
    return;
  }
  e.preventDefault();
  const behavior = calm.matches ? "instant" : "smooth";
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
// axisMenu：首頁的開場也要用到選單的部件和動畫（hero.js），所以留下這個名字。頁面上沒有選單時是 null
const axisMenu = (() => {
  const button = document.querySelector(".nav-button");
  const panel = document.getElementById("nav-menu");
  if (!button || !panel) {
    return null;
  }
  const nav = button.closest(".nav");
  const list = panel.querySelector("ul");
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  // 粉紅段的位置：對齊目前段落的文字。沒有目前段落時縮到最左邊
  const place = () => {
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

  new MutationObserver(place).observe(list, { subtree: true, attributeFilter: ["aria-current"] });
  addEventListener("resize", place);
  place();

  // 展開：標頭的下緣線縮成按鈕那麼長 → 往兩側擴散 → 往下移，選單在線的上方露出來 → 粉紅段沿著軸長出來。
  // 收起是同一組動畫倒著播，中途改變主意也能從當下的位置折返
  const TOTAL = 420; // 展開的長度（ms）
  const CLOSE_SPEED = 1.25; // 收起快一點
  const LINE = 2; // 軸線的粗細（px），和 site.css 相同
  const EASE = "cubic-bezier(.7, 0, .2, 1)";
  const EASE_SOFT = "cubic-bezier(.3, 0, .1, 1)";

  // 動畫會停留的幾個位置，依當下的版面計算
  const spots = () => {
    const { left, right } = button.getBoundingClientRect();
    const overlap = nav.clientHeight - panel.offsetTop; // 選單往上疊進標頭多少
    return {
      lineFull: "inset(0 0px 0 0px)",
      // 和按鈕一樣長
      lineShort: `inset(0 ${document.documentElement.clientWidth - right}px 0 ${left}px)`,
      // 軸線在選單的最下面，先抬回標頭的下緣
      lineRaised: `translateY(${overlap + LINE - panel.offsetHeight}px)`,
      listTucked: `inset(0 0 calc(100% - ${overlap}px) 0)`, // 項目收在標頭的下緣以上，那一段沒有字
    };
  };

  const build = () => {
    const { lineFull, lineShort, lineRaised, listTucked } = spots();

    const run = (el, frames, pseudoElement) => {
      const move = el.animate(frames, {
        duration: TOTAL,
        fill: "both",
        ...(pseudoElement && { pseudoElement }),
      });

      move.pause();
      return move;
    };

    return [
      // 線縮短，再擴散
      run(panel, [
        { clipPath: lineFull, easing: EASE },
        { clipPath: lineShort, offset: 0.2 },
        { clipPath: lineShort, offset: 0.28, easing: EASE },
        { clipPath: lineFull, offset: 0.7 },
        { clipPath: lineFull },
      ]),
      // 線往下移，項目跟著露出來
      run(
        panel,
        [
          { transform: lineRaised },
          { transform: lineRaised, offset: 0.38, easing: EASE },
          { transform: "none", offset: 0.84 },
          { transform: "none" },
        ],
        "::after",
      ),
      run(list, [
        { clipPath: listTucked },
        { clipPath: listTucked, offset: 0.38, easing: EASE },
        { clipPath: "inset(0)", offset: 0.84 },
        { clipPath: "inset(0)" },
      ]),
      // 粉紅段
      run(
        list,
        [
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 100% 0 0)", offset: 0.74, easing: EASE_SOFT },
          { clipPath: "inset(0)" },
        ],
        "::before",
      ),
    ];
  };

  let moves = [];
  // 讓選單現身，動畫停在還沒展開的那一格
  const show = () => {
    nav.classList.add("is-open");
    if (moves.length) {
      return;
    }
    moves = build();
    moves[0].onfinish = () => {
      if (!isOpen()) {
        hide();
      }
    };
  };

  // 選單消失，不留下任何動畫狀態
  const hide = () => {
    moves.forEach((move) => move.cancel());
    moves = [];
    nav.classList.remove("is-open");
  };

  const toggle = (open) => {
    if (open === isOpen()) {
      return;
    }
    button.setAttribute("aria-expanded", String(open));
    show();
    moves.forEach((move) => {
      move.playbackRate = open ? 1 : -CLOSE_SPEED;
      move.play();
      if (calm.matches) {
        move.finish();
      }
    });
  };

  let closing = 0;
  button.addEventListener("click", () => toggle(!isOpen()));
  document.addEventListener("click", (e) => {
    clearTimeout(closing);
    if (button.contains(e.target)) {
      return;
    }
    if (!panel.contains(e.target)) {
      toggle(false);
    } else if (e.target.closest("a")) {
      closing = setTimeout(() => toggle(false), 350);
    }
  });

  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !isOpen()) {
      return;
    }
    toggle(false);
    button.focus({ preventScroll: true });
  });

  // 轉成導軌時收乾淨
  phone.addEventListener("change", () => {
    toggle(false);
    hide();
  });

  return {
    button,
    panel,
    isShown: () => nav.classList.contains("is-open"),
    spots,
    show,
    hide,
    EASE,
  };
})();

// ===== 箭頭方塊 =====
// 捲過約六成的畫面高後出現在右下角，回到頁首。手機往下讀時收到畫面外，往上捲才出現，不擋內容
const fly = document.querySelector(".back-to-top");
if (fly) {
  let lastY = scrollY;
  let hidden = false;
  const place = (instant) => {
    const y = scrollY;
    if (y !== lastY) {
      hidden = phone.matches && y > lastY;
    }
    lastY = y;
    const shown = !hidden && y > innerHeight * 0.6;
    const size = parseFloat(getComputedStyle(fly).width);
    const edge = phone.matches ? 12 : 0; // 手機離畫面邊緣 12px，其他貼齊
    fly.classList.toggle("is-moving", !instant);
    fly.style.setProperty(
      "--back-to-top-position-x",
      `${Math.round(document.documentElement.clientWidth - size - edge)}px`,
    );

    fly.style.setProperty(
      "--back-to-top-position-y",
      `${Math.round(shown ? innerHeight - size - edge : innerHeight + 8)}px`,
    );

    fly.inert = !shown;
    fly.classList.add("is-placed");
  };

  place(true);
  addEventListener("scroll", () => place(), { passive: true });
  addEventListener("resize", () => place(true));
}

// ===== 頁尾年份 =====
document.getElementById("year").textContent = new Date().getFullYear();
