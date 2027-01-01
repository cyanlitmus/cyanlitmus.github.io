// Eleventy 設定：把 src/ 的頁面套上共用的頁首、頁尾，輸出到 _site/。路徑都從專案根目錄算起
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { checkCovers, checkData } from "../tools/check-data.mjs";

// 加上修改時間：預覽時改了資料，才不會讀到 Node 記住的舊版本
const readData = async (name) => {
  const path = `src/_data/${name}.js`;
  const url = `${pathToFileURL(path)}?v=${statSync(path).mtimeMs}`;
  return (await import(url)).default;
};

export default function (eleventyConfig) {
  // 不需要處理的靜態檔案，原樣複製，網址就是 src/ 底下的路徑，例如 src/logo/logo.css → /logo/logo.css
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/favicon.*");
  // 各資料夾裡的 CSS、JS、圖。[a-z]* 只取字母開頭的資料夾：底線開頭的 _data、_includes 是建置用的，不公開
  eleventyConfig.addPassthroughCopy("src/[a-z]*/**/*.{css,js,png,ico,svg}");

  // 快取版本號：依檔案內容自動產生，例如 /css/style.css?v=3f9a1c2e
  // 內容沒變，網址就不變；內容一改，訪客的瀏覽器就會抓新檔，不必再手動改 ?v=
  const hashes = new Map();
  eleventyConfig.addFilter("v", (url) => {
    if (!hashes.has(url)) {
      const hash = createHash("sha256")
        .update(readFileSync(`src${url}`))
        .digest("hex")
        .slice(0, 8);
      hashes.set(url, hash);
    }
    return `${url}?v=${hashes.get(url)}`;
  });
  // 預覽時改了 CSS/JS 要重算
  // 設計規範頁的數值表來自 tokens.css，預覽時改了要重新產生
  eleventyConfig.addWatchTarget("src/css/tokens.css");

  eleventyConfig.on("eleventy.before", () => hashes.clear());

  // 資料寫錯就讓建置失敗，不會部署
  eleventyConfig.on("eleventy.before", async () => {
    const [works, profile, skills] = await Promise.all(
      ["works", "profile", "skills"].map(readData),
    );
    const problems = checkData({ works, profile, skills });
    if (!problems.length) {
      problems.push(...(await checkCovers(works)));
    }
    if (problems.length) {
      throw new Error(`資料有 ${problems.length} 個問題：\n  ${problems.join("\n  ")}`);
    }
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    htmlTemplateEngine: "njk",
  };
}
