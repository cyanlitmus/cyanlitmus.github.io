import { phoneQuery } from "./runtime.js";

// ===== 箭頭方塊 =====
// 捲過約六成的畫面高後出現在右下角，回到頁首。手機往下讀時收到畫面外，往上捲才出現，不擋內容
export const initBackToTop = () => {
  const backToTop = document.querySelector(".back-to-top");
  if (!backToTop) {
    return;
  }
  let lastY = scrollY;
  let isHidden = false;
  const updatePosition = (isInstant) => {
    const y = scrollY;
    if (y !== lastY) {
      isHidden = phoneQuery.matches && y > lastY;
    }
    lastY = y;
    const isShown = !isHidden && y > innerHeight * 0.6;
    const size = parseFloat(getComputedStyle(backToTop).width);
    const edgeOffset = phoneQuery.matches ? 12 : 0; // 手機離畫面邊緣 12px，其他貼齊
    backToTop.classList.toggle("is-moving", !isInstant);
    backToTop.style.setProperty(
      "--back-to-top-position-x",
      `${Math.round(document.documentElement.clientWidth - size - edgeOffset)}px`,
    );

    backToTop.style.setProperty(
      "--back-to-top-position-y",
      `${Math.round(isShown ? innerHeight - size - edgeOffset : innerHeight + 8)}px`,
    );

    backToTop.inert = !isShown;
    backToTop.classList.add("is-placed");
  };

  updatePosition(true);
  addEventListener("scroll", () => updatePosition(), { passive: true });
  addEventListener("resize", () => updatePosition(true));
};
