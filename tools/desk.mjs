// 首屏的桌面：把傾斜的網點與網格預先算成平面的圖。
// 即時繪製的話，桌面是一張邊長上萬像素的圖層，手機的圖像記憶體放不下，會反覆丟棄與重畫
//
// npm run desk   產生下列圖檔，會覆蓋同名的檔案
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

// 範圍從桌面的原點量起，單位是場景的 em，和 src/home/hero.css 的 .hero-desk 相同，要一起改。
// scale 是每 em 的像素
const DESKS = [
  {
    path: "src/assets/images/hero-desk.webp",
    left: -130,
    right: 80,
    top: -95,
    bottom: 65,
    scale: 16,
  },
  {
    path: "src/assets/images/hero-desk-phone.webp",
    left: -80,
    right: 35,
    top: -95,
    bottom: 65,
    scale: 16,
  },
];

// 桌面的角度與透視距離，和 src/home/hero.css 的 .hero-desk、.hero-table 相同
const TILT = (50 * Math.PI) / 180;
const TURN = (24 * Math.PI) / 180;
const PERSPECTIVE = 170;

// 長度的單位是 em。顏色是 tokens.css 的 --palette-gray-40 與 --palette-gray-30。
// fade 是開始變淡與完全消失的半徑
const DOTS = { color: [184, 182, 196], spacing: 2.6, offset: 190, radius: 0.245, fade: [80, 133] };
const GRID = { color: [211, 209, 218], spacing: 13, width: 0.15, fade: [182, 429] };

const SAMPLES = 4; // 每個像素在兩個方向各取樣幾次
const ALPHA_STEP = 8; // 透明度的級距，減少檔案大小

const wrap = (value, size) => ((value % size) + size) % size;
const getFade = (radius, [start, end]) =>
  Math.min(Math.max((end - radius) / (end - start), 0), 1);

const isOnDot = (x, y) => {
  const { spacing, offset, radius } = DOTS;
  return (
    Math.hypot(
      wrap(x + offset, spacing) - spacing / 2,
      wrap(y + offset, spacing) - spacing / 2,
    ) < radius
  );
};
const isOnGrid = (x, y) =>
  wrap(x, GRID.spacing) < GRID.width || wrap(y, GRID.spacing) < GRID.width;

// 由畫面上的位置反推桌面上的位置（透視的反函數），再判斷那裡有沒有墨
const drawDesk = ({ left, right, top, bottom, scale }) => {
  const width = (right - left) * scale;
  const height = (bottom - top) * scale;
  const pixels = Buffer.alloc(width * height * 4);
  const step = 1 / (scale * SAMPLES);

  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      let dots = 0;
      let grid = 0;
      for (let i = 0; i < SAMPLES * SAMPLES; i += 1) {
        const screenX = left + column / scale + ((i % SAMPLES) + 0.5) * step;
        const screenY = top + row / scale + (Math.floor(i / SAMPLES) + 0.5) * step;
        const denominator = PERSPECTIVE * Math.cos(TILT) + screenY * Math.sin(TILT);
        if (denominator <= 0) {
          continue; // 地平線以上
        }
        const depth = (PERSPECTIVE * screenY) / denominator;
        const across = (screenX * (PERSPECTIVE - depth * Math.sin(TILT))) / PERSPECTIVE;
        const x = across * Math.cos(TURN) - depth * Math.sin(TURN);
        const y = across * Math.sin(TURN) + depth * Math.cos(TURN);
        const radius = Math.hypot(x, y);
        if (radius < GRID.fade[1] && isOnGrid(x, y)) {
          grid += getFade(radius, GRID.fade);
        } else if (radius < DOTS.fade[1] && isOnDot(x, y)) {
          dots += getFade(radius, DOTS.fade);
        }
      }

      const ink = dots + grid;
      const alpha = Math.round(((ink / SAMPLES ** 2) * 255) / ALPHA_STEP) * ALPHA_STEP;
      if (alpha > 0) {
        const index = (row * width + column) * 4;
        const color = grid > dots ? GRID.color : DOTS.color;
        pixels.set([...color, Math.min(alpha, 255)], index);
      }
    }
  }

  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await Promise.all(
    DESKS.map(async ({ path, ...options }) => {
      const desk = await drawDesk(options);
      await writeFile(path, desk);
      console.log(`${path}  ${Math.round(desk.length / 1024)} KB`);
    }),
  );
}
