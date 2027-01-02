// Eleventy 設定：把 src/ 的頁面套上共用的頁首、頁尾，輸出到 _site/。路徑都從專案根目錄算起
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { posix } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { checkArt, checkCovers, checkData, getTableNovels } from "../tools/check-data.mjs";
import { findMissingCharacters } from "../tools/fonts.mjs";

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

  // 小說場景的一行字：簡介接成一串，從 start 起取一段，到底了就從頭接著取。
  // length 是這一行佔場景高的百分比。字最小時一個字約佔 1.25%，多出的字由樣式截掉
  eleventyConfig.addFilter("columnText", (synopsis, start, length) => {
    // 直排時半形的點比一個字短，換成刪節號，每一行才能截在整個字的位置
    const characters = [...synopsis.join("").replaceAll("<br>", "").replaceAll("......", "……")];
    const count = Math.ceil(length / 1.25);
    return Array.from(
      { length: count },
      (_, i) => characters[(start + i) % characters.length],
    ).join("");
  });

  // 書名分兩行時較長的一行有幾個字：只在最後一個斷行處換行
  eleventyConfig.addFilter("longestTitleLine", (lines) =>
    Math.max(lines.slice(0, -1).join("").length, lines.at(-1).length),
  );

  // 預覽時改了 CSS/JS 要重算
  // 設計規範頁的內容來自這些檔案，預覽時改了要重新產生
  eleventyConfig.addWatchTarget("src/css/tokens.css");
  eleventyConfig.addWatchTarget("docs/DESIGN.md");
  eleventyConfig.addWatchTarget("docs/typography.md");

  eleventyConfig.on("eleventy.before", () => hashes.clear());

  // 資料寫錯就讓建置失敗，不會部署
  eleventyConfig.on("eleventy.before", async () => {
    const [works, profile, skills, art] = await Promise.all(
      ["works", "profile", "skills", "art"].map(readData),
    );
    const problems = checkData({ works, profile, skills, art });
    if (!problems.length) {
      problems.push(...(await checkCovers(works)), ...(await checkArt(art)));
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
