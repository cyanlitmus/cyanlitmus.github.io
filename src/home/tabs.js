// 作品名冊的滑動。軸本身用瀏覽器的橫向捲動，觸控與觸控板直接可用；這裡加上滑鼠拖曳、兩側的淡出，
// 以及把選取的作品移到中間。樣式在 tabs.css
import { reducedMotionQuery } from "../js/runtime.js";

const DRAG_THRESHOLD = 4; // px，移動超過才算拖曳，手抖一下仍是點選

// 不用 scrollIntoView：它會連頁面一起捲動
export const revealTab = (tabItem, { isInstant } = {}) => {
  const tabList = tabItem.parentElement;
  const center = tabItem.offsetLeft + tabItem.offsetWidth / 2;
  tabList.scrollTo({
    left: center - tabList.clientWidth / 2,
    behavior: isInstant || reducedMotionQuery.matches ? "instant" : "smooth",
  });
};

const initDrag = (tabList) => {
  let startX = 0;
  let startScrollLeft = 0;
  let isPressed = false;
  let isDragging = false;

  tabList.addEventListener("pointerdown", (event) => {
    isDragging = false;
    isPressed = event.pointerType === "mouse" && event.button === 0;
    startX = event.clientX;
    startScrollLeft = tabList.scrollLeft;
  });

  const endDrag = () => {
    isPressed = false;
    tabList.classList.remove("is-dragging");
  };

  tabList.addEventListener("pointermove", (event) => {
    if (!isPressed) {
      return;
    }
    // 還沒開始拖曳就移出名冊、在外面放開時，收不到 pointerup
    if (!event.buttons) {
      endDrag();
      return;
    }
    const distance = event.clientX - startX;
    if (!isDragging) {
      if (Math.abs(distance) < DRAG_THRESHOLD || tabList.scrollWidth <= tabList.clientWidth) {
        return;
      }
      isDragging = true;
      tabList.setPointerCapture(event.pointerId);
      tabList.classList.add("is-dragging");
    }
    tabList.scrollTo({ left: startScrollLeft - distance, behavior: "instant" });
  });

  tabList.addEventListener("pointerup", endDrag);
  tabList.addEventListener("pointercancel", endDrag);
  // 小片是連結，預設會被當成檔案拖走
  tabList.addEventListener("dragstart", (event) => event.preventDefault());
  // 拖曳結束時的點擊不算選取
  tabList.addEventListener(
    "click",
    (event) => {
      if (isDragging) {
        event.preventDefault();
        event.stopPropagation();
        isDragging = false;
      }
    },
    true,
  );
};

const initTabList = (tabList) => {
  const updateOverflow = () => {
    const maxScrollLeft = tabList.scrollWidth - tabList.clientWidth;
    tabList.classList.toggle("is-overflow-start", tabList.scrollLeft > 1);
    tabList.classList.toggle("is-overflow-end", tabList.scrollLeft < maxScrollLeft - 1);
  };

  tabList.addEventListener("scroll", updateOverflow, { passive: true });
  new ResizeObserver(() => {
    const selectedItem = tabList.querySelector('[aria-selected="true"]');
    if (selectedItem) {
      revealTab(selectedItem, { isInstant: true });
    }
    updateOverflow();
  }).observe(tabList);
  initDrag(tabList);
};

export const initTabs = () => document.querySelectorAll(".tabs").forEach(initTabList);
