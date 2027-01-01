import {
  EASING_ACCELERATE,
  EASING_DECELERATE,
  EASING_STANDARD,
  phoneQuery,
  reducedMotionQuery,
} from "./runtime.js";

// ===== 手機頁首的選單：預設收起，點開後往下展開成軸 =====
// 點選單外面或按 Esc 會收起。點連結時，等青色段在軸上滑到新的位置再收起。捲動不會收起，青色段跟著目前段落走
export const initMenu = () => {
  const button = document.querySelector(".nav-button");
  const panel = document.getElementById("nav-menu");
  if (!button || !panel) {
    return;
  }
  const nav = button.closest(".nav");
  const list = panel.querySelector("ul");
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  // 青色段的位置：對齊目前段落的文字。沒有目前段落時縮到最左邊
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

  // 展開：標頭的下緣線縮成按鈕那麼長 → 往兩側擴散 → 往下移，選單在線的上方露出來 → 青色段沿著軸長出來。
  // 收起是展開的倒放：青色段縮回 → 線把選單帶回標頭 → 縮成按鈕那麼長 → 擴散回整條。
  // 另外寫一組而不直接倒著播：展開時擴散和下移是重疊的，倒過來會在選單收完以前就切掉文字。
  // 還沒播完就反悔，從當下的位置折返
  const DURATION_MS = 420; // 展開、收起一樣長

  // 動畫會停留的幾個位置，依當下的版面計算
  const getKeyframeStops = () => {
    const { left, right } = button.getBoundingClientRect();
    const overlap = nav.clientHeight - panel.offsetTop; // 選單往上疊進標頭多少
    const lineWidth = parseFloat(getComputedStyle(panel, "::after").height); // 軸線的粗細
    return {
      lineFull: "inset(0 0px 0 0px)",
      // 和按鈕一樣長
      lineShort: `inset(0 ${document.documentElement.clientWidth - right}px 0 ${left}px)`,
      // 軸線在選單的最下面，先抬回標頭的下緣
      lineRaised: `translateY(${overlap + lineWidth - panel.offsetHeight}px)`,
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
      // 青色段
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

  // 轉成寬螢幕的導覽時收乾淨
  phoneQuery.addEventListener("change", () => {
    setOpen(false);
    hide();
  });
};
