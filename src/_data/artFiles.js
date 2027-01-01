// 美術資產集顯示的檔案資訊：格式、尺寸、大小。建置時由圖檔讀出，以網站根目錄的路徑查詢
import { glob, stat } from "node:fs/promises";
import { extname } from "node:path";
import sharp from "sharp";

const BYTES_PER_KB = 1024;

const describeFile = async (path) => {
  const extension = extname(path).slice(1);
  const { size } = await stat(path);
  const parts = [extension.toUpperCase()];
  const dimensions = {};
  // SVG 沒有固定尺寸；ICO 內含多種尺寸，sharp 也無法讀取
  if (!["svg", "ico"].includes(extension)) {
    const { width, height } = await sharp(path).metadata();
    Object.assign(dimensions, { width, height });
    parts.push(`${width}×${height}`);
  }
  parts.push(`${(size / BYTES_PER_KB).toFixed(1)} KB`);
  return { ...dimensions, label: parts.join("・") };
};

export default async function () {
  const files = {};
  for await (const found of glob("src/{favicon.*,{assets,art}/**/*.{png,jpg,webp,svg,ico}}")) {
    const path = found.replaceAll("\\", "/");
    files[path.replace(/^src/, "")] = await describeFile(path);
  }
  return files;
}
