// 首頁的首屏：開場動畫、桌面的對焦、電波的刪除與暫停、隱藏開關。樣式和時間表在 hero.css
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
  const FOCUS_DURATION_MS = 350; // 和 tokens.css 的 --duration-moderate 相同
  const PRINT_HOVER_DELAY_MS = 180; // 滑鼠在印樣上停留這麼久才對焦，路過不算
  const HOVER_TOLERANCE_PX = 120; // 印樣對焦後會移開，滑鼠離開原處這麼遠才算離開
  const buttons = [...hero.querySelectorAll(".hero-button")];
  let focusName = null;
  let isTouch = false;
  let isDeparting = false; // 點了入口，正在捲往段落
  let departureTimer = 0;
  let hoverTimer = 0;
  let pendingHover = null; // 停在印樣上，還沒對焦。格式和 hover 相同
  let hover = null; // 滑鼠造成的對焦：{ name, target, isButton, x, y }，target、x、y 是對焦時指到的元件和滑鼠的位置

  const setFocus = (name) => {
    if (name === focusName) {
      return;
    }
    focusName = name;
    buttons.forEach(({ dataset: { focus } }) =>
      hero.classList.toggle(`is-${focus}-focused`, focus === name),
    );
    if (name) {
      completeIntro();
    }
  };

  const cancelPendingHover = () => {
    clearTimeout(hoverTimer);
    pendingHover = null;
  };

  // 出發後焦點會移到段落，滑鼠也會離開入口。這時維持對焦，首屏捲出畫面才復原，印樣不會在眼前退回去
  const clearFocus = () => {
    if (isDeparting) {
      return;
    }
    cancelPendingHover();
    hover = null;
    setFocus(null);
  };

  const finishDeparture = () => {
    isDeparting = false;
    clearFocus();
  };

  const isNearHover = ({ clientX, clientY }) =>
    hover !== null && Math.hypot(clientX - hover.x, clientY - hover.y) < HOVER_TOLERANCE_PX;

  addEventListener(
    "pointerdown",
    (event) => {
      isTouch = event.pointerType !== "mouse";
      if (isDeparting) {
        finishDeparture(); // 捲到一半又按了別處
      }
    },
    { capture: true, passive: true },
  );
  addEventListener("keydown", () => (isTouch = false), { capture: true });

  // 對焦主要由入口觸發，移上就反應。桌面上的印樣要停留一下，人物不觸發。
  // 印樣對焦後會移開，滑鼠還在原處附近時不換焦點，畫面才不會來回跳動
  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || isDeparting) {
      return;
    }
    const target = event.target.closest("[data-focus]");
    const isButton = buttons.includes(target);
    if (hover && !hover.isButton && !isButton && isNearHover(event)) {
      return;
    }

    if (!target) {
      cancelPendingHover();
      if (hover) {
        clearFocus();
      }
      return;
    }

    const name = target.dataset.focus;
    if (name === hover?.name && isButton === hover.isButton) {
      return;
    }
    const nextHover = { name, target, isButton, x: event.clientX, y: event.clientY };
    if (isButton) {
      cancelPendingHover();
      hover = nextHover;
      setFocus(name);
      return;
    }

    if (hover) {
      clearFocus();
    }
    if (pendingHover?.target !== target) {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        hover = pendingHover;
        pendingHover = null;
        setFocus(hover.name);
      }, PRINT_HOVER_DELAY_MS);
    }
    pendingHover = nextHover;
  });
  hero.addEventListener("pointerleave", () => {
    cancelPendingHover();
    if (hover) {
      clearFocus();
    }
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
      if (hasModifierKey(event)) {
        return;
      }
      if (!isTouch || reducedMotionQuery.matches) {
        isDeparting = true;
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setFocus(button.dataset.focus);
      clearTimeout(departureTimer);
      departureTimer = setTimeout(() => {
        isTouch = false;
        button.click();
      }, FOCUS_DURATION_MS); // 對焦完成才離開
    });
  });

  // 印樣是入口的捷徑。對焦後印樣會移開，所以滑鼠還在附近時，以對焦時指到的元件為準。
  // 人物不跳轉，留給隱藏開關
  hero.querySelector(".hero-scene").addEventListener("click", (event) => {
    const target = isNearHover(event) ? hover.target : event.target;
    const print = target.closest(".hero-print");
    if (print) {
      event.stopPropagation();
      buttons.find(({ dataset }) => dataset.focus === print.dataset.focus)?.click();
    }
  });

  // 離開首屏就復原，捲回來時不會停在對焦的樣子。抵達段落後，首屏可能還有一小條在導覽列後面
  const MIN_VISIBLE_RATIO = 0.1;
  new IntersectionObserver(
    (entries) => {
      if (entries.at(-1).intersectionRatio < MIN_VISIBLE_RATIO) {
        finishDeparture();
      }
    },
    { threshold: MIN_VISIBLE_RATIO },
  ).observe(hero);
  // 捲動中途停下，首屏還看得見
  addEventListener("scrollend", () => {
    if (isDeparting) {
      finishDeparture();
    }
  });
};

// ===== 刪除電波 =====
// 電波擴散到最遠、完全透明時刪除元素，瀏覽器才會釋放它的圖層，再補上新的一道。
// 時機是動畫播完一輪，所以暫停時不會刪除。
// 新的電波接續原本的進度：從背景分頁回來時，幾道會同時替換，都從頭開始的話會疊成一道
const initWaves = (hero) => {
  hero
    .querySelector(".hero-waves")
    .addEventListener("animationiteration", ({ target: wave, animationName }) => {
      if (animationName !== "hero-wave-spread") {
        return;
      }
      const [animation] = wave.getAnimations();
      const { progress, duration } = animation.effect.getComputedTiming();
      const newWave = wave.cloneNode();
      newWave.style.animationDelay = `${-progress * duration}ms`;
      wave.replaceWith(newWave);
    });
};

// ===== 暫停電波 =====
const initPauseButton = (hero) => {
  const pauseButton = hero.querySelector(".hero-pause-button");
  pauseButton.addEventListener("click", () => {
    pauseButton.setAttribute("aria-pressed", hero.classList.toggle("is-paused"));
  });
};

// ===== 導覽列的底色 =====
// 720px 以上停在頁首時透明，桌面才會延伸到頂端（hero.css）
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
  let imageClickCount = 0; // 人物點了幾下
  let titleClickCount = 0; // 名字點了幾下
  let lastClickTime = 0; // 上一下的時間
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
  initWaves(hero);
  initPauseButton(hero);
  initNavBackground();
  initHiddenLinks();
};
