// Eleventy 設定：把 src/ 的頁面套上共用的頁首、頁尾，輸出到 _site/
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export default function (eleventyConfig) {
  // 不需要處理的靜態檔案，原樣複製（保留在 src/ 底下的路徑）
  //   所有 .css／.js：src/css、src/js 放全站共用；
  //   某一頁專用的放在那一頁的資料夾，例如 src/logo/logo.css → /logo/logo.css
  //   圖示（favicon.*）和某一頁專用的圖（如 src/logo/legacy/）也一樣原樣複製
  for (const path of ["**/*.{css,js,png,ico,svg}", "assets"]) {
    eleventyConfig.addPassthroughCopy(`src/${path}`);
  }

  // 快取版本號：依檔案內容自動產生，例如 /css/style.css?v=3f9a1c2e
  // 內容沒變，網址就不變；內容一改，訪客的瀏覽器就會抓新檔，不必再手動改 ?v=
  const hashes = new Map();
  eleventyConfig.addFilter("v", (url) => {
    if (!hashes.has(url)) {
      const hash = createHash("sha256").update(readFileSync(`src${url}`)).digest("hex").slice(0, 8);
      hashes.set(url, hash);
    }
    return `${url}?v=${hashes.get(url)}`;
  });
  // 預覽時改了 CSS/JS 要重算
  eleventyConfig.on("eleventy.before", () => hashes.clear());

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    htmlTemplateEngine: "njk",
  };
}
