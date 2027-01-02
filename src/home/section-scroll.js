// 首頁的捲動：停下來時離段落的邊緣很近，就對齊它
import { reducedMotionQuery } from "../js/runtime.js";

// 捲動本身交給瀏覽器，這裡只修正停下來之後的一小段誤差，離得遠就停在原處。
// 不用 CSS scroll snap：滾輪一次只移動一小段，會一直被吸回原位。
// 只處理滾輪、觸控與鍵盤。拖捲軸、頁內連結、搜尋與 Tab 移動焦點都停在原處
export const initSectionScroll = () => {
  const REST_MS = 140; // 這麼久沒有動靜，才算停下來
  // 最多修正畫面高的這個比例。滾輪一格約 100px，經過邊緣時一定會停在 50px 以內，所以這個範圍足夠對齊
  const MAX_DISTANCE_RATIO = 0.08;
  const TOLERANCE_PX = 2; // 段落的位置不一定是整數
  const SCROLL_KEYS = [" ", "PageUp", "PageDown", "ArrowUp", "ArrowDown"];

  const nav = document.querySelector(".nav");
  const sections = [
    ...document.querySelectorAll(".hero, .game, .novel, .plugins, .about, .contact"),
  ];
  let restTimer = 0;
  let isUserScroll = false;
  let isTouching = false;
  let restY = scrollY; // 這次捲動從哪裡開始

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

  // 應該對齊到哪裡。不必修正時傳回目前的位置
  const getTargetY = () => {
    const y = scrollY;
    // 手指橫向滑動名冊或場景時，頁面沒有移動
    if (y === restY) {
      return y;
    }
    const ranges = getRestRanges();
    if (ranges.some(({ start, end }) => y >= start - TOLERANCE_PX && y <= end + TOLERANCE_PX)) {
      return y;
    }

    // 只看這次捲動正要到達、或剛經過的邊緣。出發的那一段不算，小步離開時才不會被拉回去
    const isAhead = (edge) =>
      y > restY ? edge > restY + TOLERANCE_PX : edge < restY - TOLERANCE_PX;
    const maxDistance = innerHeight * MAX_DISTANCE_RATIO;
    const [nearestEdge] = ranges
      .flatMap(({ start, end }) => [start, end])
      .filter((edge) => isAhead(edge) && Math.abs(edge - y) <= maxDistance)
      .sort((first, second) => Math.abs(first - y) - Math.abs(second - y));
    return nearestEdge ?? y;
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
    restTimer = setTimeout(settle, REST_MS);
  };

  addEventListener(
    "scroll",
    () => {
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
