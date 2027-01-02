// Eleventy 設定：把 src/ 的頁面套上共用的頁首、頁尾，輸出到 _site/。路徑都從專案根目錄算起
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { posix } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { createPluginFolders } from "../src/home/plugin-folders.js";
import {
  checkArt,
  checkCovers,
  checkData,
  checkPluginImages,
  getTableNovels,
} from "../tools/check-data.mjs";
import { findMissingCharacters } from "../tools/fonts.mjs";
import { createNovelScene } from "../tools/novel-scene.mjs";

// 加上修改時間：預覽時改了資料，才不會讀到 Node 記住的舊版本
const readData = async (name) => {
  const path = `src/_data/${name}.js`;
  const url = `${pathToFileURL(path)}?v=${statSync(path).mtimeMs}`;
  return (await import(url)).default;
};

// 進入點直接與間接匯入的模組，用網站根目錄的路徑表示，不含進入點本身
const getDependencies = (entries) => {
  const found = new Set(entries);
  // 走訪時加入的項目也會走到
  for (const url of found) {
    const source = readFileSync(`src${url}`, "utf8");
    for (const [, specifier] of source.matchAll(/^(?:import|\}) .*?from "(\.[^"]+)";$/gm)) {
      found.add(posix.join(posix.dirname(url), specifier));
    }
  }
  return [...found].filter((url) => !entries.includes(url));
};

// 預設的快取會一直占住讀過的圖檔，預覽時 npm run cover 之類的指令就無法覆寫（Windows）
sharp.cache(false);

export default function (eleventyConfig) {
  // 不需要處理的靜態檔案，原樣複製，網址就是 src/ 底下的路徑，例如 src/art/art.css → /art/art.css
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/favicon.*");
  // 各資料夾裡的 CSS、JS、圖。[a-z]* 只取字母開頭的資料夾：底線開頭的 _data、_includes 是建置用的，不公開
  eleventyConfig.addPassthroughCopy("src/[a-z]*/**/*.{css,js,png,ico,svg}");

  // 快取版本號：依檔案內容自動產生，例如 /css/style.css?v=3f9a1c2e
  // 內容沒變，網址就不變；內容一改，訪客的瀏覽器就會抓新檔，不必再手動改 ?v=
  const hashes = new Map();
  const addVersion = (url) => {
    if (!hashes.has(url)) {
      const hash = createHash("sha256")
        .update(readFileSync(`src${url}`))
        .digest("hex")
        .slice(0, 8);
      hashes.set(url, hash);
    }
    return `${url}?v=${hashes.get(url)}`;
  };
  eleventyConfig.addFilter("v", addVersion);

  // import 的路徑不能帶版本號，由 import map 對應。沒有它，模組更新後訪客可能拿到新舊混用的版本
  eleventyConfig.addFilter("dependencies", getDependencies);
  eleventyConfig.addFilter("importMap", (urls) =>
    JSON.stringify({ imports: Object.fromEntries(urls.map((url) => [url, addVersion(url)])) }),
  );

  eleventyConfig.addFilter("onTable", getTableNovels);

  eleventyConfig.addFilter("novelScene", createNovelScene);

  eleventyConfig.addFilter("pluginFolders", createPluginFolders);

  eleventyConfig.addFilter("longestLineLength", (lines) =>
    Math.max(...lines.map((line) => line.length)),
  );

  // 結尾是冒號的一行是副標，不算在書名的長度裡
  eleventyConfig.addFilter("isLeadLine", (line) => line.endsWith("："));
  eleventyConfig.addFilter(
    "titleLength",
    (lines) => lines.filter((line) => !line.endsWith("：")).join("").length,
  );

  // 簡介超過 200 字時，書名與簡介縮小一點，才放得進一個畫面
  eleventyConfig.addFilter("isLongSynopsis", (synopsis) => synopsis.join("").length > 200);

  // 預覽時改了 CSS/JS 要重算
  // 設計規範頁的內容來自這些檔案，預覽時改了要重新產生
  eleventyConfig.addWatchTarget("src/css/tokens.css");
  eleventyConfig.addWatchTarget("docs/DESIGN.md");
  eleventyConfig.addWatchTarget("docs/typography.md");

  eleventyConfig.on("eleventy.before", () => hashes.clear());

  // 資料寫錯就讓建置失敗，不會部署
  eleventyConfig.on("eleventy.before", async () => {
    const [works, plugins, profile, skills, art] = await Promise.all(
      ["works", "plugins", "profile", "skills", "art"].map(readData),
    );
    const problems = checkData({ works, plugins, profile, skills, art });
    if (!problems.length) {
      problems.push(
        ...(await checkCovers(works)),
        ...(await checkPluginImages(plugins)),
        ...(await checkArt(art)),
      );
    }
    if (problems.length) {
      throw new Error(`資料有 ${problems.length} 個問題：\n  ${problems.join("\n  ")}`);
    }
  });

  // 字型缺字只提醒：缺的字會由 Google Fonts 補上，只是載入較慢
  eleventyConfig.on("eleventy.before", async () => {
    const missing = await findMissingCharacters();
    if (missing.length) {
      console.warn(`字型檔缺少 ${missing.length} 個字：${missing.join("")}。請執行 npm run fonts`);
    }
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    htmlTemplateEngine: "njk",
  };
}
