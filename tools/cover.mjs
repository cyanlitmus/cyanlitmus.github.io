// 由原圖產生作品封面與插件圖的各種尺寸，並清除作者資訊（EXIF、XMP）。
// 先在 src/_data/works.js 寫好那一筆。cover.cutout 為 true 時，一併產生去背圖（原圖是 {id}-cover-cutout.png）
//
// npm run cover -- novels qunqing          原圖是 resources/originals/novels/qunqing-cover.*
// npm run cover -- novels qunqing 圖.png   指定原圖
// npm run cover -- plugins cyanlitmus      插件的圖，原圖裁成 16:10
//
// 會覆蓋 src/assets/images/ 裡同名的封面
import { readdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import plugins from "../src/_data/plugins.js";
import works from "../src/_data/works.js";
import {
  getCoverNames,
  getCoverWidths,
  PLUGIN_IMAGE_RATIO,
  PLUGIN_IMAGE_WIDTHS,
} from "./check-data.mjs";

const ORIGINALS = "resources/originals";
const QUALITY = 82;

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

const findOriginal = async (type, id, suffix = "") => {
  const folder = `${ORIGINALS}/${type}`;
  const name = (await readdir(folder)).find(
    (file) => file.replace(/\.\w+$/, "") === `${id}-cover${suffix}`,
  );
  if (!name) {
    throw new Error(`${folder} 沒有 ${id}-cover${suffix} 的圖檔`);
  }
  return `${folder}/${name}`;
};

const saveCovers = async (type, name, covers) => {
  for (const { width, height, data } of covers) {
    const path = `src/assets/images/${type}/${name}-${width}.webp`;
    await writeFile(path, data);
    console.log(`${path}  ${width}×${height}  ${Math.round(data.length / 1024)} KB`);
  }
};

const runPlugin = async (id, source) => {
  if (!plugins.some((plugin) => plugin.id === id)) {
    throw new Error("用法：npm run cover -- plugins <plugins.js 裡的 id> [原圖]");
  }
  const covers = await makeCovers(
    source ?? (await findOriginal("plugins", id)),
    PLUGIN_IMAGE_WIDTHS,
  );
  const { width, height } = covers.at(-1);
  if (height !== width / PLUGIN_IMAGE_RATIO) {
    throw new Error(`原圖要先裁成 16:10，現在縮到 ${width}px 寬時高 ${height}px`);
  }
  await saveCovers("plugins", id, covers);
};

const run = async ([type, id, source]) => {
  if (type === "plugins") {
    await runPlugin(id, source);
    return;
  }
  const work = Object.hasOwn(works, type ?? "") && works[type].find((item) => item.id === id);
  if (!work) {
    throw new Error("用法：npm run cover -- <games|novels|plugins> <資料檔裡的 id> [原圖]");
  }
  for (const name of getCoverNames(work)) {
    const original =
      name === id
        ? (source ?? (await findOriginal(type, id)))
        : await findOriginal(type, id, "-cutout");
    const covers = await makeCovers(original, getCoverWidths(work, name));
    await saveCovers(type, name, covers);
    const { height } = covers.find(({ width }) => width === work.cover.width);
    if (height !== work.cover.height) {
      console.log(`works.js 的 cover.height 要改成 ${height}`);
    }
  }
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await run(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
