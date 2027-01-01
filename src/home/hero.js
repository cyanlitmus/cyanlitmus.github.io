// 首頁的首屏：開場動畫的暫停與略過、隱藏開關。樣式和時間表在 hero.css

// ===== 開場動畫 =====
// 捲動不會打斷。首屏離開畫面（或一載入就在頁面下方）時先暫停，捲回來再接著播。
// 點按或按 Tab 代表訪客要開始操作，直接完成
const initIntro = () => {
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
};

// ===== 隱藏開關 =====
// 人物連點五下，再連點「柯青」五下：打開（或收起）標誌和設計規範的入口。停三秒或點到別處就重來。
// 目標標了 data-click-target="image" 或 "title"。上面可能疊著其他圖層，所以用點擊的座標找
const initHiddenLinks = () => {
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
};

export const initHero = () => {
  initIntro();
  initHiddenLinks();
};
