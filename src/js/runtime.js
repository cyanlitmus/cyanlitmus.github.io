// 各模組共用的執行環境：媒體查詢、動畫曲線、輸入判斷

// 訪客要求減少動態
export const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");

// 手機版面，和 CSS 的 breakpoint 相同
export const phoneQuery = matchMedia("(max-width: 719px)");

// 動畫曲線只在 tokens.css 定義
export const [EASING_STANDARD, EASING_GRADUAL, EASING_DECELERATE, EASING_ACCELERATE] = [
  "--easing-standard",
  "--easing-gradual",
  "--easing-decelerate",
  "--easing-accelerate",
].map((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim());

// 按著這些鍵點連結是開新分頁或下載，這一頁不會動
export const hasModifierKey = (event) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

// 依序啟動各項功能。一項出錯時回報到主控台，其他照常執行
export const startFeatures = (features) =>
  features.forEach((startFeature) => {
    try {
      startFeature();
    } catch (error) {
      reportError(error);
    }
  });
