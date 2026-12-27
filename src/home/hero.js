// 首頁的封面：開場動畫的暫停與略過、手機選單的引導、隱藏開關。樣式和時間表在 hero.css
// phoneQuery、mobileNav 由 site.js 提供

// ===== 開場動畫 =====
// 捲動不會打斷。封面離開畫面（或一載入就在頁面下方）時先暫停，捲回來再接著播。
// 點按或按 Tab 代表訪客要開始操作，直接完成
{
  const root = document.documentElement;
  const MIN_VISIBLE_RATIO = 0.25; // 露出不到這個比例，就算離開畫面

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      root.classList.toggle("is-held", entries.at(-1).intersectionRatio < MIN_VISIBLE_RATIO);
    },
    { threshold: MIN_VISIBLE_RATIO },
  );

  visibilityObserver.observe(document.querySelector(".hero"));

  const completeIntro = (event) => {
    if (event.type === "keydown" && event.key !== "Tab") {
      return;
    }
    visibilityObserver.disconnect();
    root.classList.remove("is-held");
    root.classList.add("is-in");
    ["click", "keydown"].forEach((type) => removeEventListener(type, completeIntro));
  };

  ["click", "keydown"].forEach((type) => addEventListener(type, completeIntro));
}

// ===== 手機選單的引導 =====
// 只在手機的完整開場播一次，讓訪客注意到右上角的按鈕。選單本身不出現，只用頁首的黑線帶路：
//   畫線  和封面的地平線同時，從按鈕那一側由右往左畫出，成為頁首的黑線
//   等待  人物登場、「開發中」亮起時，標頭是靜止的
//   引導  線縮到按鈕底下，把視線帶過去；圖示亮起玫瑰粉回應，線再從按鈕往左展開
// 途中點按或按 Tab 就直接結束
if (mobileNav && document.documentElement.classList.contains("is-unlined")) {
  const { button, panel } = mobileNav;
  // 時間（ms）
  const LINE_DRAW_MS = 500; // 畫線。長度和曲線都和封面的地平線相同，只有方向相反
  const HOLD_MS = 700; // 至少等待這麼久
  const GUIDE_MS = 750; // 引導
  const ICON_RESPONSE_RATIO = 0.36; // 引導到這個比例，線縮到按鈕底下，圖示開始回應

  // 頁首的黑線從此都在
  const showNavLine = () => document.documentElement.classList.remove("is-unlined");

  const playLineDraw = () =>
    panel.animate(
      { clipPath: ["inset(0 0 0 100%)", "inset(0)"] },
      { duration: LINE_DRAW_MS, easing: EASING_STANDARD, fill: "both" },
    );

  const playGuide = () => {
    const { lineFull, lineShort } = mobileNav.getKeyframeStops();

    const lineAnimation = panel.animate(
      [
        { clipPath: lineFull, easing: EASING_STANDARD },
        { clipPath: lineShort, offset: ICON_RESPONSE_RATIO },
        { clipPath: lineShort, offset: 0.58, easing: EASING_STANDARD },
        { clipPath: lineFull },
      ],
      { duration: GUIDE_MS, fill: "both" },
    );

    const iconAnimation = button.animate(
      [
        { color: "var(--color-text-accent)" },
        { color: "var(--color-text-accent)", offset: 0.75 },
        { color: "var(--color-text-primary)" },
      ],
      { duration: GUIDE_MS * (1 - ICON_RESPONSE_RATIO), delay: GUIDE_MS * ICON_RESPONSE_RATIO },
    );

    // 三條線由下往上，依次往右縮一下再伸回來
    const barAnimations = [...button.querySelectorAll("path")].reverse().map((bar, i) =>
      bar.animate(
        [
          { scale: "1 1", transformOrigin: "right", easing: "ease-in" },
          { scale: ".3 1", transformOrigin: "right", offset: 0.4, easing: "ease-out" },
          { scale: "1 1", transformOrigin: "right" },
        ],
        { duration: 280, delay: GUIDE_MS * ICON_RESPONSE_RATIO + i * 50 },
      ),
    );

    return [lineAnimation, iconAnimation, ...barAnimations];
  };

  // 封面的「開發中」還有多久亮完。它暗下的時候才開始引導，兩處玫瑰粉不會同時出現
  const getBadgeRemainingMs = () => {
    const [animation] = document.querySelector(".hero-compact .hero-card-badge").getAnimations();
    return animation ? animation.effect.getComputedTiming().endTime - animation.currentTime : 0;
  };

  const playMenuGuide = () => {
    mobileNav.show(); // 還沒展開的選單，看起來就是頁首的黑線，下面動的都是它
    const animations = [playLineDraw()];

    const timer = setTimeout(
      () => {
        animations.push(...playGuide());
        animations[1].onfinish = finishGuide;
      },
      Math.max(LINE_DRAW_MS + HOLD_MS, getBadgeRemainingMs()),
    );

    // 恢復成平常的頁首。點的是選單按鈕時，按鈕自己的處理會接著展開
    const finishGuide = () => {
      clearTimeout(timer);
      ["click", "keydown"].forEach((type) => removeEventListener(type, handleInterrupt, true));
      phoneQuery.removeEventListener("change", finishGuide);
      animations.forEach((animation) => animation.cancel());
      showNavLine();
      mobileNav.hide();
    };

    const handleInterrupt = (event) => {
      if (event.type === "click" || event.key === "Tab") {
        finishGuide();
      }
    };

    ["click", "keydown"].forEach((type) => addEventListener(type, handleInterrupt, true));
    phoneQuery.addEventListener("change", finishGuide);
  };

  // 和封面的地平線同時開始（手機的地平線是職稱的上框線）。封面捲走時它會暫停，這裡就跟著等。
  // 輪到時，訪客已經自己打開選單、正要去別的段落，或畫面已經不是手機，就不播了
  const horizonElement = document.querySelector(".hero-compact-subtitle");
  let hasStarted = false;
  const startGuide = () => {
    if (hasStarted) {
      return;
    }
    hasStarted = true;
    const isUndisturbed = !mobileNav.isShown() && !location.hash && scrollY < innerHeight / 2;
    if (phoneQuery.matches && isUndisturbed) {
      playMenuGuide();
    } else {
      showNavLine();
    }
  };

  const [animation] = horizonElement.getAnimations();
  const isWaiting = animation && animation.currentTime < animation.effect.getTiming().delay;
  // 這支程式載入得慢，地平線已經開始了
  if (isWaiting) {
    horizonElement.addEventListener("animationstart", startGuide, { once: true });
    phoneQuery.addEventListener("change", startGuide, { once: true }); // 換成寬螢幕的封面後，它不會再開始
  } else {
    startGuide();
  }
}

// ===== 隱藏開關 =====
// 人物連點五下，再連點「柯青」五下：打開（或收起）標誌和設計規範的入口。停三秒或點到別處就重來。
// 目標標了 data-click-target="image" 或 "title"。上面可能疊著其他圖層，所以用點擊的座標找
{
  const REQUIRED_CLICKS = 5;
  const RESET_DELAY_MS = 3000;

  const hiddenLinks = document.querySelector(".hero-hidden-links");
  let imageClickCount = 0;
  let titleClickCount = 0;
  let lastClickTime = 0; // 人物、名字各點了幾下，上一下的時間
  const resetClicks = () => {
    imageClickCount = titleClickCount = 0;
  };

  document.addEventListener("click", (event) => {
    if (event.timeStamp - lastClickTime > RESET_DELAY_MS) {
      resetClicks();
    }
    lastClickTime = event.timeStamp;

    const clickedControl = event.target.closest("a, button");

    const target =
      !clickedControl &&
      document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((element) => element.dataset.clickTarget);

    if (!target) {
      resetClicks();
      return;
    }

    if (target.dataset.clickTarget === "image") {
      imageClickCount += 1;
      titleClickCount = 0;
      return;
    }

    // 順序不對
    if (imageClickCount < REQUIRED_CLICKS) {
      resetClicks();
      return;
    }

    titleClickCount += 1;
    if (titleClickCount < REQUIRED_CLICKS) {
      return;
    }

    resetClicks();
    hiddenLinks.hidden = !hiddenLinks.hidden;
    if (!hiddenLinks.hidden) {
      hiddenLinks.scrollIntoView({ block: "nearest" });
    }
  });
}
