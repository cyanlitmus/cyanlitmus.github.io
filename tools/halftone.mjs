// 把圖片翻印成單色網點。輸出只有「有墨」與「透明」兩種像素
//
// npm run halftone   由首屏的人物圖、各遊戲的去背圖產生網點版，會覆蓋同名的檔案
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import works from "../src/_data/works.js";
import { getPrintName } from "./check-data.mjs";

const FIGURE = "src/assets/images/eraTCL-hero.webp";
const FIGURE_PRINT = "src/assets/images/eraTCL-hero-print.webp";
const GAMES = "src/assets/images/games";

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

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const print = await makeHalftone(FIGURE, { width: 1086, cellSize: 11, gain: 1.1 });
  await writeFile(FIGURE_PRINT, print);
  console.log(`${FIGURE_PRINT}  ${Math.round(print.length / 1024)} KB`);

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
