// 首頁的首屏：開場動畫、桌面的對焦、電波的暫停、隱藏開關。樣式和時間表在 hero.css
import { hasModifierKey, reducedMotionQuery } from "../js/runtime.js";

// ===== 開場動畫 =====
// 首屏離開畫面（或一載入就在頁面下方）時暫停，捲回來再接著播，電波也一樣。
// 點按、按 Tab 或對焦代表訪客要開始操作，直接完成
const completeIntro = () => document.documentElement.classList.add("is-in");

const initIntro = (hero) => {
  const MIN_VISIBLE_RATIO = 0.25; // 露出不到這個比例，就算離開畫面

  new IntersectionObserver(
    (entries) => {
      const isHeld = entries.at(-1).intersectionRatio < MIN_VISIBLE_RATIO;
      document.documentElement.classList.toggle("is-held", isHeld);
    },
    { threshold: MIN_VISIBLE_RATIO },
  ).observe(hero);

  addEventListener("click", completeIntro, { once: true });
  addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      completeIntro();
    }
  });
};

// ===== 對焦 =====
// 入口和印樣標了 data-focus="games" 或 "novels"。滑鼠移上、鍵盤焦點、觸控點按都寫入同一個狀態，
// 由 CSS 決定桌面的樣子。觸控沒有「移上」，所以點按後先對焦，再前往段落
const initFocus = (hero) => {
  const FOCUS_DELAY_MS = 350; // 和 tokens.css 的 --duration-moderate 相同，對焦完成才離開
  const buttons = [...hero.querySelectorAll(".hero-button")];
  let isTouch = false;
  let departureTimer = 0;

  const setFocus = (name) => {
    buttons.forEach(({ dataset: { focus } }) =>
      hero.classList.toggle(`is-${focus}-focused`, focus === name),
    );
    if (name) {
      completeIntro();
    }
  };

  const clearFocus = () => setFocus(null);

  addEventListener(
    "pointerdown",
    (event) => {
      isTouch = event.pointerType !== "mouse";
    },
    { capture: true, passive: true },
  );
  addEventListener("keydown", () => (isTouch = false), { capture: true });

  hero.querySelectorAll("[data-focus], .hero-figure").forEach((element) => {
    const name = element.dataset.focus ?? "games"; // 人物屬於主打的遊戲
    element.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") {
        setFocus(name);
      }
    });
    element.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") {
        clearFocus();
      }
    });
  });

  buttons.forEach((button) => {
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) {
        setFocus(button.dataset.focus);
      }
    });
    button.addEventListener("blur", clearFocus);

    // 先攔下觸控的點按，對焦完成後再點一次，交給導覽與進場照常處理
    button.addEventListener("click", (event) => {
      if (!isTouch || reducedMotionQuery.matches || hasModifierKey(event)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setFocus(button.dataset.focus);
      clearTimeout(departureTimer);
      departureTimer = setTimeout(() => {
        isTouch = false;
        button.click();
      }, FOCUS_DELAY_MS);
    });
  });

  // 印樣是入口的捷徑。人物不跳轉，留給隱藏開關
  hero.querySelectorAll(".hero-print").forEach((print) => {
    print.addEventListener("click", (event) => {
      event.stopPropagation();
      buttons.find(({ dataset }) => dataset.focus === print.dataset.focus)?.click();
    });
  });

  // 離開首屏就復原，捲回來時不會停在對焦的樣子
  new IntersectionObserver((entries) => {
    if (!entries.at(-1).isIntersecting) {
      clearFocus();
    }
  }).observe(hero);
};

// ===== 暫停電波 =====
const initPauseButton = (hero) => {
  const pauseButton = hero.querySelector(".hero-pause-button");
  pauseButton.addEventListener("click", () => {
    pauseButton.setAttribute("aria-pressed", hero.classList.toggle("is-paused"));
  });
};

// ===== 導覽列的底色 =====
// 停在頁首時透明，桌面才會延伸到頂端
const initNavBackground = () => {
  const nav = document.querySelector(".nav");
  const updateBackground = () => nav.classList.toggle("is-scrolled", scrollY > 0);
  addEventListener("scroll", updateBackground, { passive: true });
  updateBackground();
};

// ===== 隱藏開關 =====
// 人物連點五下，再連點「柯青」五下：打開（或收起）美術資產和設計規範的入口。停三秒或點到別處就重來。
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
  const hero = document.querySelector(".hero");
  initIntro(hero);
  initFocus(hero);
  initPauseButton(hero);
  initNavBackground();
  initHiddenLinks();
};
