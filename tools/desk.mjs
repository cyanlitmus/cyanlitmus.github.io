// 首屏的桌面與電波：把傾斜的網點與網格預先算成平面的圖，電波畫成圓。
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
const getFade = (radius, [start, end]) => Math.min(Math.max((end - radius) / (end - start), 0), 1);

const isOnDot = (x, y) => {
  const { spacing, offset, radius } = DOTS;
  return (
    Math.hypot(wrap(x + offset, spacing) - spacing / 2, wrap(y + offset, spacing) - spacing / 2) <
    radius
  );
};
const isOnGrid = (x, y) => wrap(x, GRID.spacing) < GRID.width || wrap(y, GRID.spacing) < GRID.width;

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

// 電波的一圈。圖是 300 單位見方，顏色是 tokens.css 的 --palette-gray-50 與 --palette-cyan-40
const WAVE_SIZE = 1200;
const WAVES = [
  { path: "src/assets/images/hero-wave.webp", color: "#9b98a6", lineWidth: 0.35 },
  { path: "src/assets/images/hero-wave-signal.webp", color: "#1cc4dc", lineWidth: 1.1 },
];

// 透視讓圓的線條遠處細、近處粗。圖只有一張，取最常看到的大小（半徑 80em）當作粗細：
// 遠端是原本的 0.5 倍，近端 2.1 倍。做法是內圈往上偏，兩圈之間就是線條
const drawWave = ({ color, lineWidth }) => {
  const outer = 149 + lineWidth * 0.65;
  const inner = 149 - lineWidth * 0.65;
  const circle = (radius, centerY) =>
    `M${150 - radius} ${centerY}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0z`;
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${WAVE_SIZE}" height="${WAVE_SIZE}" viewBox="0 0 300 300"><path fill="${color}" fill-rule="evenodd" d="${circle(outer, 150)}${circle(inner, 150 - lineWidth * 0.8)}"/></svg>`,
    ),
  )
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const save = async (path, image) => {
    await writeFile(path, image);
    console.log(`${path}  ${Math.round(image.length / 1024)} KB`);
  };
  await Promise.all([
    ...DESKS.map(async ({ path, ...options }) => save(path, await drawDesk(options))),
    ...WAVES.map(async ({ path, ...options }) => save(path, await drawWave(options))),
  ]);
}
