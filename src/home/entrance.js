// 首頁各段的進場動畫。等級數字也在這裡，和「關於」的進場共用時間
import { reducedMotionQuery } from "../js/runtime.js";
import { createMenuGuide } from "./menu-guide.js";

// 關於的等級從 1 數到 Lv. 後面的數字。慢、快、慢：開頭和最後幾級看得清楚，中間連跳。
// 跟著段落播放與暫停，暫停時不留下每一格的更新
const createCounter = (element, clock) => {
  const scale = element.closest(".is-navigated") ? 1.25 : 1; // 和這一段的進場一樣放慢
  const delayMs = 240 * scale;
  const durationMs = 1360 * scale; // 字先長出來，再開始數

  const text = element.textContent;
  const maxLevel = parseInt(text.replace(/\D/g, ""), 10);
  element.style.minWidth = `${element.getBoundingClientRect().width}px`; // 寬度先固定，旁邊的字才不會跟著動
  let frameId = 0;
  let resolveFinished;
  const finished = new Promise((resolve) => {
    resolveFinished = resolve;
  });

  const updateCount = () => {
    const progress = Math.max(0, Math.min((clock.currentTime - delayMs) / durationMs, 1));
    const easedProgress = progress < 0.5 ? 4 * progress ** 3 : 1 - 4 * (1 - progress) ** 3;
    // 捨去小數：progress 到 1 才升到最後一級
    element.textContent = text.replace(/\d+/, Math.floor(1 + (maxLevel - 1) * easedProgress));
    if (progress < 1) {
      frameId = requestAnimationFrame(updateCount);
      return;
    }

    element.style.minWidth = "";
    resolveFinished();
  };

  const pause = () => cancelAnimationFrame(frameId);
  const play = () => {
    pause();
    frameId = requestAnimationFrame(updateCount);
  };

  return { finished, play, pause };
};

// onComplete：看得見的部分演完時呼叫，段落比畫面高時會呼叫好幾次
const enterOnScroll = (section, onComplete) => {
  const coverImages = [
    ...section.querySelectorAll(
      ".is-active .work-image img, .is-active .game-scene img, .plugin-folder:is(.is-selected, .is-previous) img",
    ),
  ];
  const levelElement = section.querySelector(".about-title b"); // 只有「關於」有
  const levelText = levelElement && levelElement.textContent;
  let levelCounter = null; // 開演時才建立
  let isReady = false;
  let isInView = false;
  let isHeld = false; // 封面載好、在畫面中間、還在往頁內連結的目標捲動
  let isPlaying = false;
  let hasStarted = false;
  let isFinished = false;
  // 這一段已經播了多久，跟著段落一起暫停
  const clock = new Animation(new KeyframeEffect(null, null, Infinity));

  // 段落裡位置較低的部分，等自己的中線進到畫面才播。手機的段落比畫面高，只看整段的話，這些會在畫面外就播完
  const parts = [
    ...section.querySelectorAll(
      ".about-description, .about-titles, .about-equipment, .about-skills, .about-drops, .contact-email, .contact-actions, .contact-description, .signal",
    ),
  ];

  const updatePlayback = () => {
    if (isFinished) {
      return;
    }
    isPlaying = isReady && isInView && !isHeld;
    section.classList.toggle("is-waiting", !isPlaying);
    if (!isPlaying) {
      clock.pause();
      levelCounter?.pause();
      return;
    }

    clock.play();
    if (!hasStarted) {
      hasStarted = true;
      const completions = section
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished);
      if (levelElement) {
        levelCounter = createCounter(levelElement, clock);
        completions.push(levelCounter.finished);
      }
      // 手機中途轉向會取消一部分動畫，其餘播完後一樣要收尾
      Promise.allSettled(completions).then(() => {
        if (!isFinished) {
          finish();
        }
      });
    }

    levelCounter?.play();
    startVisibleParts();
    Promise.allSettled(getRunningAnimations().map((animation) => animation.finished)).then(
      onComplete,
    );
  };

  const getRunningAnimations = () =>
    section
      .getAnimations({ subtree: true })
      .filter((animation) => animation.playState === "running");

  // 剛捲到的部分開播：還沒輪到它，就跟上整段的時間；已經過了，就從它的第一個動作播起。同時捲到的維持先後順序。
  // 位置自己量：IntersectionObserver 會扣掉裁切的範圍，進場前被遮罩藏住的部分對它來說永遠看不到
  const startVisibleParts = () => {
    if (!isPlaying) {
      return;
    }

    const dueParts = parts.filter((part) => {
      const { top, bottom } = part.getBoundingClientRect();
      const center = (top + bottom) / 2;
      return part.classList.contains("is-waiting") && center > 0 && center < innerHeight;
    });

    const animations = dueParts.flatMap((part) => part.getAnimations({ subtree: true }));
    const firstDelay = Math.min(
      ...animations.map((animation) => animation.effect.getTiming().delay),
    );
    animations.forEach((animation) => {
      animation.currentTime = Math.min(clock.currentTime, firstDelay);
    });

    dueParts.forEach((part) => part.classList.remove("is-waiting"));
  };

  const finish = () => {
    isFinished = true;
    levelCounter?.pause();
    if (levelElement) {
      levelElement.textContent = levelText;
      levelElement.style.minWidth = "";
    }

    section.classList.remove("is-entering", "is-waiting");
    parts.forEach((part) => part.classList.remove("is-waiting"));
    clock.cancel();
    visibilityObserver.disconnect();
    preloadObserver.disconnect();
    removeEventListener("scroll", startVisibleParts);
    removeEventListener("resize", startVisibleParts);
    section.removeEventListener("click", finish, true);
    section.removeEventListener("focusin", handleFocus);
  };

  // 點頁內連結時，焦點會移到段落本身，不算訪客在操作
  const handleFocus = (event) => {
    if (event.target !== section) {
      finish();
    }
  };

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      isInView = entries.at(-1).isIntersecting;
      updatePlayback();
    },
    { rootMargin: "-25% 0px" },
  );

  // 封面是延遲載入，而且一開始被裁切藏住，瀏覽器可能不會去抓。快捲到時主動載入，載好（或等滿 0.8 秒）才開演
  const preloadObserver = new IntersectionObserver(
    async (entries) => {
      if (!entries.at(-1).isIntersecting) {
        return;
      }
      preloadObserver.disconnect();
      if (coverImages.length) {
        await Promise.race([
          Promise.all(
            coverImages.map((image) => {
              image.loading = "eager";
              return image.decode().catch(() => {});
            }),
          ),
          new Promise((resolve) => setTimeout(resolve, 800)),
        ]);
      }

      isReady = true;
      updatePlayback();
    },
    { rootMargin: "100% 0px" },
  );

  section.classList.add("is-entering", "is-waiting");
  parts.forEach((part) => part.classList.add("is-waiting"));
  visibilityObserver.observe(section);
  preloadObserver.observe(section);
  addEventListener("scroll", startVisibleParts, { passive: true });
  addEventListener("resize", startVisibleParts);
  // 捕獲階段：要比名冊格子自己的點擊先執行，切換動畫才不會和進場疊在一起
  section.addEventListener("click", finish, true);
  section.addEventListener("focusin", handleFocus);
  return {
    isPlaying: () => isPlaying && !isFinished && getRunningAnimations().length > 0,
    setPaused: (isPaused) => {
      isHeld = isPaused;
      updatePlayback();
    },
  };
};

// ===== 遊戲、小說、插件、關於、聯絡的進場 =====
// 第一次捲到畫面中間才播，離開就暫停，捲回來接著播。在這一段點按或把焦點移進來，立刻完成。
// 樣式（is-entering 進場中、is-waiting 暫停）由這裡加上，程式沒有執行時內容照常顯示
export const initEntrance = () => {
  if (reducedMotionQuery.matches) {
    return;
  }
  const guideMenu = createMenuGuide(() => sections.some((section) => section.isPlaying()));
  const sections = [...document.querySelectorAll(".game, .novel, .plugins, .about, .contact")].map(
    (section) => enterOnScroll(section, guideMenu),
  );

  // 點頁內連結時，等捲到定位才開演：路過的段落不會先播掉，抵達的段落從頭播。
  // 位置連續兩次沒變就算到了（不是每個瀏覽器都有 scrollend）
  let scrollTimer = 0;
  const setSectionsPaused = (isPaused) =>
    sections.forEach((section) => section.setPaused(isPaused));

  const resumeSections = () => {
    clearTimeout(scrollTimer);
    setSectionsPaused(false);
  };

  // 從連結過來的段落播得慢而完整（home.css）。從別頁帶 # 進來的也算
  const markNavigated = (hash) =>
    document.getElementById(hash.slice(1))?.classList.add("is-navigated");
  markNavigated(location.hash);

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]:not([role="tab"])');
    if (!link) {
      return;
    }
    markNavigated(link.hash);
    setSectionsPaused(true);
    let y = scrollY;
    const checkScrollEnd = () => {
      if (scrollY === y) {
        resumeSections();
        return;
      }

      y = scrollY;
      scrollTimer = setTimeout(checkScrollEnd, 120);
    };

    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(checkScrollEnd, 300);
  });

  addEventListener("scrollend", resumeSections);
};
