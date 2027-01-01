// 把圖片翻印成單色網點。輸出只有「有墨」與「透明」兩種像素
//
// npm run halftone   由首屏的人物圖產生網點版和失焦版，由各遊戲的去背圖產生網點版，會覆蓋同名的檔案
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import works from "../src/_data/works.js";
import { getPrintName } from "./check-data.mjs";

const FIGURE = "src/assets/images/eraTCL-hero.webp";
const FIGURE_PRINT = "src/assets/images/eraTCL-hero-print.webp";
const GAMES = "src/assets/images/games";

// 人物的失焦版，對焦小說時使用，灰階。事先做好，瀏覽器就不必即時計算模糊。
// BLUR 是模糊的半徑，單位是場景的 em。人物寬 38em，四周各加 2em 給暈開的邊緣，和 src/home/hero.css 的 .hero-figure 相同
const FIGURE_WIDTH = 38;
const BLUR_MARGIN = 2;
const FIGURE_BLURRED = "src/assets/images/eraTCL-hero-blurred.webp";
const BLURRED_WIDTH = 300;
const BLUR = 0.3;

// 和 CSS 的 grayscale(1) 相同的係數
const GRAYSCALE = Array(3).fill([0.2126, 0.7152, 0.0722]);

// 首屏的顏色由 CSS 的 mask 決定。遊戲的網點版是延後載入的 <img>，石墨色直接寫在圖上，
// 數值和 tokens.css 的 --palette-graphite 相同
const GRAPHITE = [20, 23, 26];

// 網線 45 度，全站一致。cellSize 是網點的間距（px），gain 是墨量的倍率，
// exposure 是翻印前提亮的倍率，ink 是墨的顏色
const makeHalftone = async (
  source,
  { width, cellSize, gain, exposure = 1, ink: color = [0, 0, 0] },
) => {
  const { data, info } = await sharp(source)
    .rotate()
    .resize({ width, withoutEnlargement: false })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pixels = Buffer.alloc(data.length);
  const frequency = (2 * Math.PI * Math.SQRT1_2) / cellSize;

  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % info.width;
    const y = Math.floor(i / 4 / info.width);
    const light = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
    const luminance = Math.min(light * exposure, 1);
    const ink = Math.min((1 - luminance) * (data[i + 3] / 255) * gain, 0.97);
    const wave = Math.cos((x + y) * frequency) + Math.cos((y - x) * frequency);
    // 門檻從 0.08 起算：接近白色的地方完全沒有網點
    const threshold = (wave / 4 + 0.5) * 0.92 + 0.08;
    if (ink > threshold) {
      pixels.set([...color, 255], i);
    }
  }

  return sharp(pixels, { raw: { width: info.width, height: info.height, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
};

const makeBlurred = async (source) => {
  const pixelsPerEm = BLURRED_WIDTH / (FIGURE_WIDTH + BLUR_MARGIN * 2);
  const margin = Math.round(BLUR_MARGIN * pixelsPerEm);
  const padded = await sharp(source)
    .resize({ width: BLURRED_WIDTH - margin * 2 })
    .extend({
      top: margin,
      bottom: margin,
      left: margin,
      right: margin,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  return sharp(padded)
    .blur(BLUR * pixelsPerEm)
    .recomb(GRAYSCALE)
    .webp({ quality: 80, alphaQuality: 60 })
    .toBuffer();
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const print = await makeHalftone(FIGURE, { width: 1086, cellSize: 11, gain: 1.1 });
  await writeFile(FIGURE_PRINT, print);
  console.log(`${FIGURE_PRINT}  ${Math.round(print.length / 1024)} KB`);

  const blurred = await makeBlurred(FIGURE);
  await writeFile(FIGURE_BLURRED, blurred);
  console.log(`${FIGURE_BLURRED}  ${Math.round(blurred.length / 1024)} KB`);

  for (const game of works.games.filter(getPrintName)) {
    const path = `${GAMES}/${getPrintName(game)}`;
    const gamePrint = await makeHalftone(`${GAMES}/${game.id}-cutout-${game.cover.large}.webp`, {
      width: 1248,
      cellSize: 11,
      gain: 1,
      exposure: 1.3,
      ink: GRAPHITE,
    });
    await writeFile(path, gamePrint);
    console.log(`${path}  ${Math.round(gamePrint.length / 1024)} KB`);
  }
}
