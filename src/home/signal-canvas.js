// 電波層與衝擊波共用的 canvas 工具

// 螢幕的像素倍率，最多 2 倍：粗線條不需要更高的解析度
export const getPixelRatio = () => Math.min(devicePixelRatio || 1, 2);

// 立刻釋放 canvas 的點陣圖。只移除元素的話，要等瀏覽器回收，連點時手機會同時留著好幾張
export const releaseCanvas = (canvas) => {
  canvas.width = canvas.height = 0;
  canvas.remove();
};
