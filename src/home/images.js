// 播動畫前先把圖載好並解碼。封面是延遲載入，直接播的話動畫會演在空白上。切換作品與進場共用

const IMAGE_TIMEOUT_MS = 700; // 圖最多等這麼久，網路慢時照樣開演

export const loadImages = (images) =>
  Promise.all(
    images.map((image) => {
      image.loading = "eager";
      return image.decode().catch(() => {});
    }),
  );

export const waitForImages = (images) =>
  Promise.race([
    loadImages(images),
    new Promise((resolve) => setTimeout(resolve, IMAGE_TIMEOUT_MS)),
  ]);
