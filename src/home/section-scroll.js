// 首頁的捲動：停下來時，沿著捲動的方向移到完整的段落
import { reducedMotionQuery } from "../js/runtime.js";

// 捲動本身交給瀏覽器，這裡只補上停下來之後剩的距離。
// 不用 CSS scroll snap：滾輪一次只移動一小段，會一直被吸回原位。
// 只處理滾輪、觸控與鍵盤。拖捲軸、頁內連結、搜尋與 Tab 移動焦點都停在原處
export const initSectionScroll = () => {
  const REST_MS = 140; // 這麼久沒有動靜，才算停下來
  const REDUCED_MOTION_REST_MS = 500; // 減少動態時是直接跳過去，等久一點，慢慢滾才不會連跳好幾段
  const OVERSHOOT_RATIO = 0.3; // 剛經過的段落，超過不到畫面高的這個比例就退回去，不再往下一段
  const TOLERANCE_PX = 2; // 段落的位置不一定是整數
  const SCROLL_KEYS = [" ", "PageUp", "PageDown", "ArrowUp", "ArrowDown"];

  const nav = document.querySelector(".nav");
  const sections = [
    ...document.querySelectorAll(".hero, .game, .novel, .plugins, .about, .contact"),
  ];
  let restTimer = 0;
  let isUserScroll = false;
  let isTouching = false;
  let isScrollingDown = true;
  let previousY = scrollY;
  let restY = scrollY; // 上一次停好的位置

  // 每一段可以停的範圍。剛好一屏的段落只有一個位置；比畫面高的，從上緣到下緣對齊畫面都可以停
  const getRestRanges = () => {
    const maxY = document.documentElement.scrollHeight - innerHeight;
    const ranges = sections.map((section) => {
      const { top, bottom } = section.getBoundingClientRect();
      // 網址列收起後才用到的空白不算內容（home.css 的 scroll-margin-bottom，負值）
      const blankHeight = parseFloat(getComputedStyle(section).scrollMarginBottom);
      const start = Math.min(Math.max(0, top + scrollY - nav.offsetHeight), maxY);
      const end = Math.min(bottom + blankHeight + scrollY - innerHeight, maxY);
      return { start, end: Math.max(start, end) };
    });

    return [...ranges, { start: maxY, end: maxY }]; // 最後是頁尾
  };

  // 應該移到哪裡。已經停在段落上就不動
  const getTargetY = () => {
    const y = scrollY;
    const ranges = getRestRanges();
    const nextIndex = ranges.findIndex(({ end }) => y <= end + TOLERANCE_PX);
    const next = ranges[nextIndex];
    if (!next || y >= next.start - TOLERANCE_PX) {
      return y;
    }

    const previousEnd = ranges[nextIndex - 1].end;
    const overshoot = innerHeight * OVERSHOOT_RATIO;
    if (isScrollingDown) {
      const hasPassedPrevious = restY < previousEnd - TOLERANCE_PX;
      return hasPassedPrevious && y - previousEnd < overshoot ? previousEnd : next.start;
    }
    const hasPassedNext = restY > next.start + TOLERANCE_PX;
    return hasPassedNext && next.start - y < overshoot ? next.start : previousEnd;
  };

  const settle = () => {
    const isPinchZoomed = visualViewport.scale > 1; // 放大時在看細節，不移動
    if (!isUserScroll || isTouching || isPinchZoomed) {
      return;
    }
    const targetY = getTargetY();
    isUserScroll = false;
    restY = targetY;
    if (targetY !== scrollY) {
      scrollTo({ top: targetY, behavior: reducedMotionQuery.matches ? "instant" : "smooth" });
    }
  };

  const waitForRest = () => {
    clearTimeout(restTimer);
    restTimer = setTimeout(settle, reducedMotionQuery.matches ? REDUCED_MOTION_REST_MS : REST_MS);
  };

  addEventListener(
    "scroll",
    () => {
      if (scrollY !== previousY) {
        isScrollingDown = scrollY > previousY;
      }
      previousY = scrollY;
      if (isUserScroll) {
        waitForRest();
      } else {
        restY = scrollY;
      }
    },
    { passive: true },
  );

  addEventListener(
    "wheel",
    (event) => {
      // 按住 Ctrl 是縮放頁面
      if (!event.ctrlKey && event.deltaY) {
        isUserScroll = true;
      }
    },
    { passive: true },
  );

  addEventListener("keydown", (event) => {
    if (!event.defaultPrevented && SCROLL_KEYS.includes(event.key)) {
      isUserScroll = true;
    }
  });

  // 手指還按著時不移動
  addEventListener(
    "touchmove",
    () => {
      isTouching = true;
      isUserScroll = true;
    },
    { passive: true },
  );
  ["touchend", "touchcancel"].forEach((type) =>
    addEventListener(
      type,
      (event) => {
        isTouching = event.touches.length > 0;
        waitForRest();
      },
      { passive: true },
    ),
  );

  // 滑鼠按下：可能是拖捲軸或點連結
  addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") {
      isUserScroll = false;
    }
  });
};
