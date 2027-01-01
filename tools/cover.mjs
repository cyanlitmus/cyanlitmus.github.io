// 由原圖產生作品封面的三種尺寸，並清除作者資訊（EXIF、XMP）。小說另外產生首屏桌面用的網點版。
// 先在 src/_data/works.js 寫好那一筆
//
// npm run cover -- novels qunqing          原圖是 resources/originals/novels/qunqing-cover.*
// npm run cover -- novels qunqing 圖.png   指定原圖
//
// 會覆蓋 src/assets/images/ 裡同名的封面
import { readdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import works from "../src/_data/works.js";
import { getCoverWidths, hasPrint } from "./check-data.mjs";
import { makeHalftone } from "./halftone.mjs";

const ORIGINALS = "resources/originals";
const QUALITY = 82;
const PRINT = { width: 680, cellSize: 6, gain: 1.08 };

// 每種寬度一張 WebP。sharp 預設不保留中繼資料，這裡再確認一次
export const makeCovers = async (source, widths) => {
  const original = await sharp(source).metadata();
  const widest = Math.max(...widths);
  if (original.width < widest) {
    throw new Error(`原圖只有 ${original.width}px 寬，不夠做 ${widest}px 的封面`);
  }
  return Promise.all(
    widths.map(async (width) => {
      const { data, info } = await sharp(source)
        .rotate()
        .resize({ width })
        .webp({ quality: QUALITY, smartSubsample: true })
        .toBuffer({ resolveWithObject: true });
      const { exif, xmp, iptc } = await sharp(data).metadata();
      if (exif || xmp || iptc) {
        throw new Error(`${width}px 的封面還留有作者資訊`);
      }
      return { width, height: info.height, data };
    }),
  );
};

const findOriginal = async (type, id) => {
  const folder = `${ORIGINALS}/${type}`;
  const name = (await readdir(folder)).find((file) => file.replace(/\.\w+$/, "") === `${id}-cover`);
  if (!name) {
    throw new Error(`${folder} 沒有 ${id}-cover 的圖檔`);
  }
  return `${folder}/${name}`;
};

const run = async ([type, id, source]) => {
  const work = Object.hasOwn(works, type ?? "") && works[type].find((item) => item.id === id);
  if (!work) {
    throw new Error("用法：npm run cover -- <games|novels> <works.js 裡的 id> [原圖]");
  }
  const original = source ?? (await findOriginal(type, id));
  const covers = await makeCovers(original, getCoverWidths(work));
  for (const { width, height, data } of covers) {
    const path = `src/assets/images/${type}/${id}-${width}.webp`;
    await writeFile(path, data);
    console.log(`${path}  ${width}×${height}  ${Math.round(data.length / 1024)} KB`);
  }
  if (hasPrint(type, work)) {
    const path = `src/assets/images/${type}/${id}-print.webp`;
    const print = await makeHalftone(original, PRINT);
    await writeFile(path, print);
    console.log(`${path}  網點版  ${Math.round(print.length / 1024)} KB`);
  }
  const { height } = covers.find(({ width }) => width === work.cover.width);
  if (height !== work.cover.height) {
    console.log(`works.js 的 cover.height 要改成 ${height}`);
  }
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await run(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
